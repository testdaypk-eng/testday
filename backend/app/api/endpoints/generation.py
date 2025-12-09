from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from fastapi.responses import FileResponse
import os

from app.db.database import get_session
from app.schemas.generation import GenerationRequest
from app.services.exam_assembler import assemble_exam_paper, GENERATED_PAPERS_DIR

router = APIRouter()
router_download = APIRouter()

# --- FIX: Added 'async' ---
@router.post("/pdf", status_code=status.HTTP_200_OK)
async def handle_generate_paper_pdf(
    *,
    session: Session = Depends(get_session),
    request: GenerationRequest
):
    """
    Generates a PDF exam paper (Public). Uses Headless Browser.
    """
    try:
        # --- FIX: Added 'await' ---
        paper_meta = await assemble_exam_paper(session=session, request=request)
        return paper_meta
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error generating PDF: {str(e)}")

@router_download.get("/download/{filename}")
def download_paper(filename: str):
    if ".." in filename or "/" in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
        
    file_path = os.path.join(GENERATED_PAPERS_DIR, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
        
    return FileResponse(file_path, media_type='application/pdf', filename=filename)