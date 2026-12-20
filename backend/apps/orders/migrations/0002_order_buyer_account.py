"""Buyurtma endi qurilmaga emas, akkauntga tegishli.

Eski (qurilma ID li) buyurtmani akkauntga bog'lab bo'lmaydi: bunday buyurtma bo'lsa, migratsiya
hech narsani o'chirmasdan to'xtaydi.
"""
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def stop_if_orders_exist(apps, schema_editor):
    if apps.get_model("orders", "Order").objects.exists():
        raise RuntimeError("Bazada akkauntsiz buyurtmalar bor: avval ularni akkauntga bog'lash kerak")


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("orders", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(stop_if_orders_exist, migrations.RunPython.noop),
        migrations.RemoveConstraint(model_name="order", name="order_once"),
        migrations.RemoveIndex(model_name="order", name="order_buyer_idx"),
        migrations.RemoveField(model_name="order", name="buyer_id"),
        migrations.AddField(
            model_name="order",
            name="buyer",
            field=models.ForeignKey(
                db_index=False,
                default=None,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="orders",
                to=settings.AUTH_USER_MODEL,
            ),
            preserve_default=False,
        ),
        migrations.AddIndex(
            model_name="order", index=models.Index(fields=["buyer", "-id"], name="order_buyer_idx")
        ),
        migrations.AddConstraint(
            model_name="order",
            constraint=models.UniqueConstraint(fields=("buyer", "idempotency_key"), name="order_once"),
        ),
    ]
