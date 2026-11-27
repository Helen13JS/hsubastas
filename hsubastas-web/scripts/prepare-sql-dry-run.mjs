import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const base=path.resolve('supabase');
const files=['admin-dashboard.sql','fulfillment.sql','admin-moderation.sql','business-profiles.sql','auction-search.sql','notifications.sql','auction-deadlines.sql','reviews.sql'];
const chunks=['begin;'];
for(const name of files){
  const sql=await readFile(path.join(base,name),'utf8');
  chunks.push(`\n-- DRY RUN ${name}\n`,sql.replace(/^\s*(?:begin|commit);\s*$/gim,''));
}
chunks.push('\nrollback;\n');
const target=path.join(base,'.temp','qa-new-migrations.sql');
await mkdir(path.dirname(target),{recursive:true});
await writeFile(target,chunks.join('\n'));
console.log(`Preparado: ${files.length} migraciones, una transacción con ROLLBACK.`);
