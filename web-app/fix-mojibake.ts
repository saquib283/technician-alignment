import fs from 'fs';
import path from 'path';
import { translateTextBatch } from './lib/ai/translator';
import dotenv from 'dotenv';

dotenv.config();

function flattenObj(obj: any, parent: string = '', res: Record<string, string> = {}) {
    for (let key in obj) {
        let propName = parent ? parent + '.' + key : key;
        if (typeof obj[key] == 'object' && obj[key] !== null) {
            flattenObj(obj[key], propName, res);
        } else {
            res[propName] = obj[key];
        }
    }
    return res;
}

function unflattenObj(data: Record<string, string>) {
    let result: any = {};
    for (let i in data) {
        let keys = i.split('.');
        keys.reduce((r, e, j) => {
            return r[e] || (r[e] = isNaN(Number(keys[j + 1])) ? (keys.length - 1 === j ? data[i] : {}) : []);
        }, result);
    }
    return result;
}

async function run() {
    const enFile = fs.readFileSync(path.join(__dirname, 'messages', 'en.json'), 'utf8');
    const enObj = JSON.parse(enFile);
    const flat = flattenObj(enObj);
    const entries = Object.entries(flat);
    
    for (const lang of ['hi', 'ur']) {
        console.log(`Translating to ${lang}...`);
        const resultFlat: Record<string, string> = {};
        const BATCH_SIZE = 40;
        
        for (let i = 0; i < entries.length; i += BATCH_SIZE) {
            const batch = Object.fromEntries(entries.slice(i, i + BATCH_SIZE));
            console.log(`Batch ${Math.floor(i/BATCH_SIZE) + 1} of ${Math.ceil(entries.length/BATCH_SIZE)}`);
            try {
                const res = await translateTextBatch(batch as Record<string,string>, lang === 'hi' ? 'Hindi' : 'Urdu');
                Object.assign(resultFlat, res);
            } catch (e) {
                console.error(e);
                Object.assign(resultFlat, batch); // fallback
            }
        }
        
        const nested = unflattenObj(resultFlat);
        fs.writeFileSync(path.join(__dirname, 'messages', `${lang}.json`), JSON.stringify(nested, null, 2), 'utf8');
        console.log(`Done ${lang}`);
    }
}

run();
