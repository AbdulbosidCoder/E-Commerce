"""Sinash uchun namuna tovarlar: docker compose exec backend python manage.py seed_demo"""
from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageDraw

from apps.catalog import services
from apps.catalog.models import Category, Product

CATEGORIES = [
    ("Poyabzal", "Обувь", "Shoes"),
    ("Kiyim", "Одежда", "Clothing"),
    ("Aksessuarlar", "Аксессуары", "Accessories"),
]
# nomi, kategoriya, narx, eski narx, o'lchamlar, ranglar, rasm rangi
PRODUCTS = [
    ("Yengil krossovka", 0, 450_000, 590_000, ["41", "42", "43"], ["Oq", "Qora"], "#2C9658"),
    ("Charm tufli", 0, 620_000, None, ["40", "41", "42"], ["Qora"], "#3B2F2A"),
    ("Yozgi sandal", 0, 180_000, None, ["38", "39"], ["Jigarrang"], "#C8A464"),
    ("Paxta futbolka", 1, 95_000, 120_000, ["S", "M", "L", "XL"], ["Oq", "Yashil"], "#1FAD79"),
    ("Jinsi shim", 1, 280_000, None, ["30", "32", "34"], ["Ko'k"], "#33588A"),
    ("Qishki kurtka", 1, 890_000, 1_100_000, ["M", "L"], ["Qora"], "#17201B"),
    ("Charm kamar", 2, 130_000, None, [""], ["Qora", "Jigarrang"], "#8C6B2E"),
    ("Sport sumka", 2, 240_000, None, [""], ["Kulrang"], "#66706A"),
]


def picture(color, number):
    img = Image.new("RGB", (900, 900), "#EEF2EF")
    draw = ImageDraw.Draw(img)
    offset = number * 60
    draw.rounded_rectangle((150 + offset, 250, 690 + offset, 650), 90, fill=color)
    draw.ellipse((330 + offset, 330, 510 + offset, 510), fill="#FFFFFF")
    out = BytesIO()
    img.save(out, "PNG")
    return ContentFile(out.getvalue(), name="demo.png")


class Command(BaseCommand):
    help = "Namuna kategoriya va tovarlar qo'shadi (qayta ishlatilsa takrorlanmaydi)"

    def handle(self, *args, **options):
        categories = [
            Category.objects.get_or_create(name=uz, defaults={"name_ru": ru, "name_en": en, "position": i})[0]
            for i, (uz, ru, en) in enumerate(CATEGORIES)
        ]
        added = 0
        for title, category, price, old_price, sizes, colors, shade in PRODUCTS:
            if Product.objects.filter(title=title).exists():
                continue
            variants = [
                {"size": size, "color": color, "price": price, "old_price": old_price, "stock": 10}
                for size in sizes
                for color in colors
            ]
            product = services.save_product(
                Product(),
                {
                    "title": title,
                    "description": "Namuna tovar. Sotuvchi panelida o'zgartirish yoki arxivlash mumkin.",
                    "category": categories[category],
                    "variants": variants,
                },
            )
            services.add_images(product, [picture(shade, i) for i in range(3)])
            services.set_status(product, Product.Status.ACTIVE)
            added += 1
        self.stdout.write(f"Qo'shildi: {added} ta tovar")
