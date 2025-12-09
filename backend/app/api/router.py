from fastapi import APIRouter

from app.api.endpoints import auth, subjects, chapters, questions, generation, exams, grading, classes

api_router = APIRouter()

# Include the auth router (for login)
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])

# Include the class router
api_router.include_router(classes.router, prefix="/classes", tags=["Classes/Grades"])

# Include the subject router
api_router.include_router(subjects.router, prefix="/subjects", tags=["Subjects"])

# Include the chapter router
api_router.include_router(chapters.router, prefix="/chapters", tags=["Chapters"])

# Include the question bank router
api_router.include_router(questions.router, prefix="/questions", tags=["Question Bank & AI Generator"])

# Include the paper generation router
api_router.include_router(generation.router, prefix="/generate", tags=["Paper Generation"])
api_router.include_router(generation.router_download, prefix="/papers", tags=["Paper Download"])

# Include the public-facing exam-taking router
api_router.include_router(exams.router, prefix="/exam", tags=["Exam Taking"])
# Include the admin-facing grading router
api_router.include_router(grading.router, prefix="/grading", tags=["Grading"])