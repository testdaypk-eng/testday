import pdfplumber
import re
from typing import List, Dict, Any

# Regex to find chapter/unit headings
CHAPTER_HEADING_REGEX = re.compile(
    r'^\s*(CHAPTER|UNIT)\s+(\d+)\s*[:\-\s]*(.*)\s*$',
    re.IGNORECASE | re.MULTILINE
)

def extract_all_text_from_pdf(filepath: str) -> List[Dict[str, str]]:
    """
    Extracts all text from the PDF and returns it as a list of large chunks.
    Since the user has clean, text-based PDFs, we rely on a simple full-text extraction.
    """
    all_text = ""
    print(f"Opening PDF for text extraction: {filepath}")
    
    try:
        with pdfplumber.open(filepath) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    all_text += text + "\n\n"
        
        if not all_text.strip():
            raise ValueError("PDF opened successfully but no text could be extracted. Ensure the PDF is text-selectable.")

        # For the LLM, we can just send the entire book as one big chunk, 
        # or segment it by chapter titles if found. Let's segment by detected headings.
        
        text_chunks = []
        
        # Strategy: Segment based on headers (Chapter/Unit)
        matches = list(CHAPTER_HEADING_REGEX.finditer(all_text))
        
        if len(matches) > 1:
            # Segment by detected chapters
            for i, match in enumerate(matches):
                start_pos = match.end()
                if i + 1 < len(matches):
                    end_pos = matches[i+1].start()
                else:
                    end_pos = len(all_text)
                    
                chapter_name = match.group(0).strip()
                text_content = all_text[start_pos:end_pos].strip()

                if text_content:
                    text_chunks.append({
                        "chapter_name": chapter_name,
                        "text": text_content
                    })
            print(f"Parsed {len(text_chunks)} chapters using regex segmentation.")
            return text_chunks
            
        else:
            # Fallback: Send the entire document as a single chunk
            print("No chapter headings found. Sending document as a single text chunk.")
            text_chunks.append({
                "chapter_name": "Full Syllabus Text",
                "text": all_text.strip()
            })
            return text_chunks

    except Exception as e:
        print(f"Error processing PDF file {filepath}: {e}")
        raise