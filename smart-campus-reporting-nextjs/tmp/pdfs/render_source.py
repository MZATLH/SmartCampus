import sys, os
sys.path.insert(0, r"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1201-1055-0_26.1201.1055.0_x64__3k8sg7r9htsxt\dependencies\python")
from pypdfium2 import PdfDocument
from PIL import Image, ImageOps, ImageDraw
p=r"C:\Users\Muhammad  Zirly\Downloads\SMART CAMPUS REPORTING KELOMPOK 2 (1).pdf"
out=r"C:\Users\Muhammad  Zirly\.gemini\antigravity\scratch\verceljut\smart-campus-reporting-nextjs\tmp\pdfs"
pdf=PdfDocument(p)
nums=[1,4,6,14,40,56,138,145,157]
thumbs=[]
for n in nums:
 page=pdf[n-1]
 bitmap=page.render(scale=0.55)
 img=bitmap.to_pil().convert('RGB')
 img.thumbnail((360,510))
 card=Image.new('RGB',(380,550),'white')
 card.paste(img,((380-img.width)//2,25))
 ImageDraw.Draw(card).text((12,7),f'PDF page {n}',fill='black')
 thumbs.append(card)
sheet=Image.new('RGB',(380*3,550*3),(230,230,230))
for i,img in enumerate(thumbs): sheet.paste(img,((i%3)*380,(i//3)*550))
sheet.save(os.path.join(out,'source_uml_contact.png'))
print(os.path.join(out,'source_uml_contact.png'))
