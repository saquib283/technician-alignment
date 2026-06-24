import { translateTextBatch } from './lib/ai/translator';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
    try {
        const res = await translateTextBatch({ test: "Hello World" }, "es");
        console.log(res);
    } catch(e) {
        console.error("FAIL", e);
    }
}
run();
