// The browser entry as a page uses it: given the files as data, it reads none. shapes.test.ts runs
// this with --disallow-code-generation-from-strings, which makes eval and new Function throw, as a
// content security policy without unsafe-eval does, and gives it on stdin { files, cases }: the files,
// and a JSON list of calls, each a method's name, or checkMessage, and its arguments. It answers with a JSON list of
// what each call returned, on stdout.

import { readFileSync } from 'node:fs'
import { checkMessage, loadShapes, type Files } from '../src/browser.ts'

let made = true
try {
  new Function('')
} catch {
  made = false
}
if (made) throw new Error('code was made from a string: run this with --disallow-code-generation-from-strings')
type Call = [method: 'checkEntry' | 'checkAnswer' | 'ask' | 'match' | 'checkMessage', ...args: unknown[]]
const { files, cases } = JSON.parse(readFileSync(0, 'utf8')) as { files: Files; cases: Call[] }
const browser = loadShapes(files)
process.stdout.write(JSON.stringify(cases.map(([method, ...args]) => (method === 'checkMessage' ? checkMessage(args[0]) : (browser[method] as (...args: unknown[]) => unknown)(...args)))))
