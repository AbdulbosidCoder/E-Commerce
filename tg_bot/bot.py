"""Telegram botlar: chat bot emas, faqat Mini App (web view) ochadi.

Har panel uchun alohida bot: tokeni .env da bor bo'lgan bot ishga tushadi.
"""
import asyncio
import logging
import os

from aiogram import Bot, Dispatcher
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, MenuButtonWebApp, Message, WebAppInfo

BOTS = {
    "BUYER": ("Do'konni ochish", "Sanad do'koniga xush kelibsiz!"),
    "SELLER": ("Panelni ochish", "Sotuvchi paneli"),
}


async def run(token, url, button, text):
    bot = Bot(token)
    dispatcher = Dispatcher()
    app = WebAppInfo(url=url)

    @dispatcher.message(CommandStart())
    async def start(message: Message):
        keyboard = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text=button, web_app=app)]])
        await message.answer(text, reply_markup=keyboard)

    await bot.set_chat_menu_button(menu_button=MenuButtonWebApp(text=button, web_app=app))
    await dispatcher.start_polling(bot, handle_signals=False)


async def main():
    jobs = []
    for name, (button, text) in BOTS.items():
        token = os.getenv(f"{name}_BOT_TOKEN")
        url = os.getenv(f"{name}_APP_URL", "")
        if not token:
            logging.info("%s_BOT_TOKEN bo'sh: bu bot ishga tushmaydi", name)
        elif not url.startswith("https://"):
            logging.error("%s_APP_URL https:// bilan boshlanishi kerak (Telegram talabi)", name)
        else:
            jobs.append(run(token, url, button, text))
    await asyncio.gather(*jobs)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())
