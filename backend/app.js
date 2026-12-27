const express = require("express")

const healthRouter = require("./routes/healthRoute.js") 
const authRoute = require("./routes/authRoute.js");
const matchRoute = require("../backend/routes/matchRoute.js")


const cors = require("cors")
const app = express()

app.use(express.json())
app.use(cors({
   origin: "http://localhost:5173",
   credentials: true
}))




//Routes
app.use("/api/health", healthRouter);
app.use("/api/auth", authRoute);
app.use("/api/matches", matchRoute);




module.exports = app