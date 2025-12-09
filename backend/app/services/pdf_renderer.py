import os
import base64
from jinja2 import Environment, FileSystemLoader
from playwright.async_api import async_playwright
from typing import Dict, Any

# Setup Jinja2 environment
template_dir = os.path.join(os.path.dirname(__file__), '..', 'templates')
jinja_env = Environment(loader=FileSystemLoader(template_dir))

def get_font_base64():
    """
    Reads the Noto font file and returns it as a base64 string.
    This ensures the font is embedded directly in the HTML, preventing 'box' issues.
    """
    # Ensure this matches your actual filename in backend/app/templates/fonts/
    font_path = os.path.join(template_dir, 'fonts', 'Noto.ttf')
    
    try:
        with open(font_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    except FileNotFoundError:
        print(f"⚠️ FONT ERROR: Could not find font at {font_path}. Urdu may not render correctly.")
        return ""

async def render_paper_to_pdf(
    template_name: str,
    context_data: Dict[str, Any],
    output_path: str,
    use_default_css: bool = True
):
    """
    Renders PDF using Playwright with Base64 Embedded Fonts and MathJax support.
    """
    try:
        # 1. Get Font Data & Inject into Context
        font_b64 = get_font_base64()
        context_data['font_b64'] = font_b64

        # 2. Render HTML from Jinja template
        template = jinja_env.get_template(template_name)
        html_content = template.render(**context_data)

        # 3. Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # 4. Launch Browser (Headless Chrome)
        async with async_playwright() as p:
            browser = await p.chromium.launch(
                headless=True,
                args=['--no-sandbox', '--disable-setuid-sandbox']
            )
            page = await browser.new_page()
            
            # 5. Set Content
            # 'networkidle' is good, but not enough for MathJax
            await page.set_content(html_content, wait_until="networkidle")
            
            # --- NEW: Wait for MathJax to finish rendering ---
            # This ensures equations are drawn BEFORE taking the PDF snapshot
            try:
                await page.evaluate("""
                    async () => {
                        if (window.MathJax) {
                            // MathJax 3.x specific promise to wait for rendering
                            await window.MathJax.typesetPromise();
                        }
                    }
                """)
            except Exception as e:
                # Log warning but don't stop PDF generation
                print(f"⚠️ MathJax wait warning: {e}")
            # ------------------------------------------------
            
            # 6. Generate PDF
            await page.pdf(
                path=output_path,
                format="A4",
                print_background=True,
                margin={"top": "1.0cm", "bottom": "1.0cm", "left": "1.0cm", "right": "1.0cm"}
            )
            
            await browser.close()

        print(f"✅ Successfully rendered PDF: {output_path}")

    except Exception as e:
        print(f"🔥 Critical Error rendering {template_name}: {e}")
        raise e