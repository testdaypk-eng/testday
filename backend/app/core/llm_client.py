import httpx
import json
from typing import List, Dict, Any, Optional
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from app.core.config import settings

# --- Structured Prompt Template ---

LLM_PROMPT_TEMPLATE = """
You are an exam question generator specialized in the Pakistan PTB board style. You will be given textual content from a syllabus and generation constraints. Produce a JSON object only — no explanation.

Input:
- "source": an array of objects { "chapter_name": string, "text": "<extracted chapter text>" }
- "requirements": { "num_mcq": int, "num_short": int, "num_long": int }.

Task:
1. Create MCQs, short questions, and long questions based ONLY on the provided source texts.
2. The total number of questions must match the requirements exactly.
3. For MCQs: provide 4 options (A-D) and one correct option letter.
4. For all types (MCQ, Short, Long): Assign marks and difficulty (easy, medium, hard).
5. Only MCQs require an 'explanation' field. Short/Long answers do NOT need a model answer or explanation.
6. Return a JSON object exactly matching the schema below.

JSON Schema expected:
{
  "paper_meta": {
    "title": "string",
    "subject": "string",
    "total_marks": int
  },
  "questions": [
    {
      "type": "mcq" | "short" | "long",
      "text": "string",
      "marks": int,
      "difficulty": "easy" | "medium" | "hard",
      "options": ["A text","B text","C text","D text"], // only for mcq
      "answer": "A" | "B" | "C" | "D" | "N/A",
      "explanation": "string" // required for MCQ key
    }
  ]
}

Return ONLY this JSON. Ensure valid JSON, no trailing commas.
"""
# --- End of Prompt Template ---

def _construct_llm_payload(
    source_data: List[Dict[str, str]],
    requirements: Dict[str, Any]
) -> str:
    """Constructs the full prompt string combining template, source texts, and requirements."""
    
    input_data = {
        "source": source_data,
        "requirements": requirements
    }
    
    input_json = json.dumps(input_data, indent=2)

    full_prompt_input = f"{LLM_PROMPT_TEMPLATE}\n\nHere is the specific data for this request:\n\nInput: {input_json}"
    return full_prompt_input


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    reraise=True
)
async def generate_questions(
    source_data: List[Dict[str, str]],
    requirements: Dict[str, Any]
) -> dict:
    """Calls the Gemini API to generate exam questions and returns raw JSON dictionary."""
    
    api_key = settings.GEMINI_API_KEY
    # Use a modern, fast model
    api_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"
    
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not configured in .env file.")

    full_prompt = _construct_llm_payload(source_data, requirements)
    
    payload = {
        "contents": [{"parts": [{"text": full_prompt}]}],
        "config": {
            "responseMimeType": "application/json",
            "temperature": 0.5,
        }
    }
    
    headers = {"Content-Type": "application/json"}
    params = {"key": api_key}

    print(f"Calling Gemini API to generate questions...")
    
    async with httpx.AsyncClient(timeout=300.0) as client:
        response = await client.post(
            api_url,
            headers=headers,
            params=params,
            json=payload
        )
        response.raise_for_status()

        response_data = response.json()
        
        if "error" in response_data:
            raise httpx.HTTPStatusError(
                f"Gemini API Error: {response_data['error']}",
                request=response.request,
                response=response
            )

        # Extract text/JSON part
        try:
            raw_text = response_data['candidates'][0]['content']['parts'][0]['text']
            # Attempt to extract JSON block (handling markdown fences)
            match = re.search(r'```json\s*(\{.*?\})\s*```', raw_text, re.DOTALL)
            json_text = match.group(1) if match else raw_text
            
            return json.loads(json_text)
        
        except Exception as e:
            raise ValueError(f"Failed to parse LLM response. Raw text: {raw_text}")