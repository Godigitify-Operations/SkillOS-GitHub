import os
from PIL import Image

dashboard_dir = r"skillos-web\public\dashboard"

png_files = [
    "hero-learner-avatar.png",
    "ai-coach-bot.png",
    "skill-passport-illustration.png",
    "skill-passport-qr.png",
]

for filename in png_files:
    png_path = os.path.join(dashboard_dir, filename)
    if not os.path.exists(png_path):
        print(f"Skipping {filename}: not found")
        continue

    webp_filename = os.path.splitext(filename)[0] + ".webp"
    webp_path = os.path.join(dashboard_dir, webp_filename)

    with Image.open(png_path) as im:
        # Resize if dimension is excessively huge for web display (> 1200px)
        max_dim = 1200
        if im.width > max_dim or im.height > max_dim:
            im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        # Save as high-quality WebP with alpha preservation
        im.save(webp_path, "WEBP", quality=90, method=6)

    orig_size = os.path.getsize(png_path)
    new_size = os.path.getsize(webp_path)
    reduction = (1 - (new_size / orig_size)) * 100
    print(f"Converted {filename} ({orig_size / 1024:.1f} KB) -> {webp_filename} ({new_size / 1024:.1f} KB) [{reduction:.1f}% reduction]")

