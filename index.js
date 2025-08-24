import express from "express";
import cors from "cors";
import axios from "axios";
import cron from "node-cron";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (_, res) => {
  res.json("Hello world");
});
const PORT = 3002;

let transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL,
    pass: process.env.APP_KEY,
  },
});

transporter
  .verify()
  .then(() => console.log("SMTP ok"))
  .catch(console.error);

const fetchWeather = async () => {
  const weather = await axios.get(
    `https://api.weatherapi.com/v1/current.json?key=${process.env.WEATHER_API_KEY}&q=Almaty&lang=ru`
  );
  return weather.data;
};

const getAlmatyWeather = async () => {
  const weather = await fetchWeather();
  return {
    temp: weather.current.temp_c,
    condition: weather.current.condition.text,
    humidity: weather.current.humidity,
    updated: weather.current.last_updated,
  };
};

const sendEmail = async () => {
  try {
    const weather = await getAlmatyWeather();

    const mailOptions = {
      from: process.env.GMAIL,
      to: process.env.GMAIL,
      subject: "Todays weather",
      html: `
            <div style="font-family: Arial, sans-serif; font-size: 16px; color: #333;">
            <p>В Алматы сейчас ${weather.temp}°C, ${weather.condition}</p>
            </div>
        `,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        return console.log("Ошибка", error);
      }
      console.log("OK", info);
    });
  } catch (e) {
    console.error(e);
  }
};

const timerForSend = () => {
  cron.schedule(
    "0 9 * * *",
    async () => {
      console.log("⏰ Отправляем прогноз погоды...");
      await sendEmail();
    },
    { timezone: "Asia/Almaty" }
  );
};
const start = async () => {
  app.listen(PORT, async () => {
    console.log("Server starting on " + PORT);
    timerForSend();
  });
};

start();
