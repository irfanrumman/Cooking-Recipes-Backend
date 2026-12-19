import "dotenv/config";
import app from "./app";
import config from "./config/index";
import { prisma } from "./lib/prisma";
import { redisClient } from "./lib/redis";
import { transporter } from "./lib/nodemailer";
import { deleteRejectedComments } from "./lib/cron";

const PORT = config.port;

async function main() {
    try {
        await prisma.$connect();
        console.log("Connected to the database successfully.");

        await redisClient.connect();
		console.log("Redis Connected Successfully.");

        await transporter.verify();
		console.log("Nodemailer Connected Successfully.");

        await deleteRejectedComments();

       app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
       });

    } catch (error) {
        console.error("Error starting the server:", error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

main();