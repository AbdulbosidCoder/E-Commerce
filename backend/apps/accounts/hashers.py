import threading

from django.contrib.auth.hashers import Argon2PasswordHasher

_turn = threading.Lock()


class Argon2(Argon2PasswordHasher):
    """OWASP tavsiyasi (19 MB). Standart 100 MB da ko'p odam birdan kirsa, xotira yetmay qoladi.

    Har jarayonda bir vaqtda bitta parol hisoblanadi. Hammasi birdan hisoblansa, xotira ajratish
    navbatida server 20-30 soniya qotib qoladi (1000 kishilik sinovda o'lchangan), umumiy tezlik esa oshmaydi.
    """

    time_cost = 2
    memory_cost = 19 * 1024
    parallelism = 1

    def encode(self, password, salt):
        with _turn:
            return super().encode(password, salt)

    def verify(self, password, encoded):
        with _turn:
            return super().verify(password, encoded)
