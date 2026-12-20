"""Server sozlamasi. Bir vaqtda ishlanadigan so'rovlar = workers * threads."""
import os

bind = "0.0.0.0:8000"
workers = int(os.getenv("WEB_WORKERS", "4"))
threads = int(os.getenv("WEB_THREADS", "8"))
worker_class = "gthread"
# Navbatda kutib turadigan ulanishlar: odam birdan ko'paysa ham rad etilmaydi.
backlog = 2048
timeout = 60
keepalive = 30
# max_requests ataylab yo'q: gthread worker yangilanganda ochiq ulanishlarni uzib,
# yuklama paytida ayrim so'rovlarni yo'qotadi (1000 kishilik testda ko'rilgan).
