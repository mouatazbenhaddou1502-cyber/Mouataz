import fs from 'fs';
let content = fs.readFileSync('services/geminiService.ts', 'utf8');

content = content.replace(
  "const imageUrl = \\`https://quickchart.io/chart?v=3&bkg=white&w=800&h=600&c=\\${encodeURIComponent(chartConfigString)}\\`;",
  "const imageUrl = `https://quickchart.io/chart?v=3&bkg=white&w=800&h=600&c=${encodeURIComponent(chartConfigString)}`;"
);

fs.writeFileSync('services/geminiService.ts', content);
