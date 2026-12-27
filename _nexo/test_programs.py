"""Regression test. Only run against a trusted copy of this project.
Executes the built-in Nexo examples with fixed inputs in Node.js and Python.
No chat history, attachments, model downloads, or network access required.
"""
import json
from pathlib import Path
import subprocess
import sys

source = (Path(__file__).parent.parent / 'index.html').read_text(encoding='utf-8')
code = source[source.index('const examples=['):source.index('function legacyProgramming')]
runner = r"""
const tidy=s=>s.toLowerCase().replaceAll('ё','е').replace(/\s+/gu,' ').trim();
const response=(mode,text,short=text,extra={})=>({mode,text,short,...extra});
""" + code + r"""
const out = [];
const prompts = [
 'НОД двух чисел','НОК двух чисел','подсчет гласных','подсчет слов','анаграммы',
 'максимум массива','минимум массива','решето Эратосфена','проверка скобок',
 'вложенные списки в плоский','найти пару с заданной суммой','медиана',
 'быстрая сортировка','частота символов','линейный поиск','слияние двух списков',
 'сумма цифр числа','из цельсия в фаренгейты','проверка на нечетность','квадрат числа',
 'площадь круга','последовательность Фибоначчи','факториал','число Фибоначчи','палиндром',
 'простое число','бинарный поиск','пузырьковая сортировка','убрать дубликаты',
 'сортировка массива','среднее арифметическое','перевернуть строку',
 'сумма элементов массива','проверка четности','сложение двух чисел','умножение двух чисел'
];
function verify(prompt,name,input,expected) {
 const py=nexoCode.program('Напиши на Python функцию для задачи: '+prompt);
 const js=nexoCode.program('А теперь на JavaScript',py);
 if(py?.program?.name!==name || js?.program?.name!==name || js.program.lang!=='js')
   throw Error(prompt+' -> '+py?.program?.name+' / '+js?.program?.name+' expected '+name);
 out.push({name,py:py.short,js:js.short,input,expected});
}
if(prompts.length!==nexoCode.all.length)throw Error('Update the regression cases');
nexoCode.all.forEach(([,name,,, ,input,expected],i)=>verify(prompts[i],name,input,expected));
verify('выбрать уникальные четные числа из списка по убыванию','process_numbers','[0,2,2,3,4,-1]','[4,2,0]');
verify('сумма квадратов положительных чисел','process_numbers','[-2,1,3]','10');
verify('по формуле x^2 + 3*y','calculate','2, 5','19');
verify('рекурсивный факториал','factorial','0','1');
verify('сортировка пузырьком по убыванию','bubble_sort','[20,5,4,8]','[20,8,5,4]');
verify('быстрая сортировка по убыванию','quicksort','[20,5,4,8]','[20,8,5,4]');
verify('палиндром','is_palindrome','"А роза упала на лапу Азора"','True');
verify('скобки','brackets','"([)]"','False');
console.log(JSON.stringify(out));
"""
tests = json.loads(subprocess.check_output(['node'],input=runner,text=True,timeout=12))
python, javascript = [], []
for t in tests:
    value=t['expected']
    if value == 'cba':
        value = '"cba"'
    call = t['name']+'('+t['input']+')'
    python.extend([t['py'], f'assert {call} == {value}, "{t["name"]}"'])
    value = value.replace('True','true').replace('False','false')
    javascript.append('{\n'+t['js']+'\nrequire("node:assert/strict").deepEqual('+call+', '+value+');\n}')
for cmd,examples in [([sys.executable,'-I'],python),(['node'],javascript)]:
    subprocess.run(cmd,input='\n'.join(examples),text=True,timeout=15,check=True)
    print(cmd[0],len(examples) if cmd[0]=='node' else len(tests),'checks passed')
