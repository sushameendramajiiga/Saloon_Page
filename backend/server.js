const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const axios = require("axios");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

app.use(cors());
app.use(express.json());

let analytics = {
  dailyRevenue: 0,
  invoices: [],
};

app.post("/api/invoice/create", async (req, res) => {
  try {
    const {
      customerPhone,
      services,
      total,
      paymentMethod,
    } = req.body;

    const invoiceNumber = `INV-${Date.now()}`;

    const invoice = {
      invoiceNumber,
      customerPhone,
      services,
      total,
      paymentMethod,
      createdAt: new Date(),
    };

    analytics.invoices.push(invoice);
    analytics.dailyRevenue += total;

    // WhatsApp API Integration
    await axios.post(
      `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: customerPhone,
        type: "template",
        template: {
          name: "hello_world",
          language: {
            code: "en_US",
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    io.emit("newInvoice", invoice);

    res.json({
      success: true,
      invoiceNumber,
      message: "Invoice generated and WhatsApp message sent",
    });

  } catch (error) {
    console.log(error.response?.data || error.message);

    res.status(500).json({
      success: false,
      message: "Invoice generation failed",
    });
  }
});

app.get("/api/analytics/daily", (req, res) => {
  res.json({
    revenue: analytics.dailyRevenue,
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});
