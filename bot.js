require("dotenv").config();

const { Telegraf, Markup } = require("telegraf");

const { BOT_TOKEN, WEBAPP_URL, ADMIN_CHAT_ID } = process.env;

if (!BOT_TOKEN) {
  console.error("BOT_TOKEN is missing. Copy .env.example to .env and add your BotFather token.");
  process.exit(1);
}

if (!WEBAPP_URL) {
  console.error("WEBAPP_URL is missing. Add the public Mini App URL to .env.");
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

function formatMoney(value) {
  return `$${Number(value).toLocaleString("en-US")}`;
}

function appKeyboard() {
  return Markup.inlineKeyboard([
    Markup.button.webApp("Открыть Levuva CS", WEBAPP_URL)
  ]);
}

bot.start(async ctx => {
  await ctx.reply(
    "Добро пожаловать в Levuva CS. Открой Mini App, пополни демо-баланс и попробуй кейсы.",
    appKeyboard()
  );
});

bot.command("app", async ctx => {
  await ctx.reply("Mini App Levuva CS готов к запуску.", appKeyboard());
});

bot.on("message", async ctx => {
  const webAppData = ctx.message?.web_app_data?.data;
  if (!webAppData) return;

  let event;
  try {
    event = JSON.parse(webAppData);
  } catch {
    await ctx.reply("Не удалось прочитать данные из Mini App.");
    return;
  }

  if (event.type !== "withdraw_request") return;

  const request = event.payload;
  const userLabel = request.username ? `@${request.username}` : `ID ${request.userId || ctx.from.id}`;
  const text = [
    "Новая заявка на вывод",
    `Игрок: ${userLabel}`,
    `Предмет: ${request.itemName}`,
    `Стоимость: ${formatMoney(request.itemPrice)}`,
    `Steam Trade URL: ${request.tradeUrl}`,
    `Дата: ${request.createdAt}`
  ].join("\n");

  if (ADMIN_CHAT_ID) {
    await ctx.telegram.sendMessage(ADMIN_CHAT_ID, text);
  }

  await ctx.reply("Заявка на вывод получена. Администратор проверит ее вручную.");
});

bot.catch((error, ctx) => {
  console.error(`Bot error for update ${ctx.update?.update_id}:`, error);
});

bot.launch().then(() => {
  console.log("Levuva CS bot is running.");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
