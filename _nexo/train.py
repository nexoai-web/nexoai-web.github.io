"""Train both compact Nexo networks from random initialization, without downloads.
Run with Python 3 and NumPy: OPENBLAS_NUM_THREADS=2 python train.py > weights.json
"""
import json
import re
import numpy as np

rng = np.random.default_rng(42)


def train(x, y, sizes, iterations, rate, classification=False):
    weights = [rng.normal(0, (2/a)**.5, (a, b)).astype('f') for a,b in zip(sizes,sizes[1:])]
    biases = [np.zeros(w.shape[1], 'f') for w in weights]
    params = weights + biases
    m, v = [np.zeros_like(p) for p in params], [np.zeros_like(p) for p in params]
    for step in range(1, iterations+1):
        ids = rng.integers(len(x), size=128)
        layers = [x[ids]]
        for w,b in zip(weights,biases):
            z = layers[-1] @ w + b
            layers.append(np.maximum(0,z))
        if classification:
            z = np.exp(z-z.max(axis=1,keepdims=True))
            z /= z.sum(axis=1,keepdims=True)
        d = (z-y[ids])/len(ids)
        grads = [None]*len(params)
        for i in reversed(range(len(weights))):
            grads[i], grads[i+len(weights)] = layers[i].T@d, d.sum(axis=0)
            if i:
                d = (d@weights[i].T)*(layers[i]>0)
        lr = rate*(1-0.92*step/iterations)*(1-0.999**step)**.5/(1-0.9**step)
        for p,g,a,b in zip(params,grads,m,v):
            a *= .9
            a += .1*g
            b *= .999
            b += .001*g*g
            p -= lr*a/(np.sqrt(b)+1e-8)
    return [[w.T.round(6).tolist(), b.round(6).tolist()] for w,b in zip(weights,biases)]


def sky():
    # A conditional neural field. Coordinates are elevation above the horizon,
    # angular distance from the sun, time of day and the cloud noise sample.
    x = rng.random((55000,4)).astype('f')
    y,r,t,n = x.T
    stops = [0,.24,.46,.73,1]
    horizon = [[48,76,125],[205,118,123],[255,181,106],[253,224,189],[204,232,248]]
    zenith = [[5,10,35],[23,24,71],[31,55,113],[51,106,169],[25,105,178]]
    def shade(p):
        return np.stack([np.interp(t,stops,c) for c in np.array(p).T],axis=1)
    sky = shade(horizon)+(shade(zenith)-shade(horizon))*(y**.64)[:,None]
    sky += (np.exp(-5*r)*(1-y*.66)*(.4+t))[:,None]*[158,95,54]
    cover = np.clip((n-.51)*5,0,.94)*(1-y*.25)
    light = shade([[56,67,103],[184,92,118],[255,152,102],[255,226,194],[254,253,249]])
    light -= (np.maximum(0,n-.75)*210)[:,None]
    rgb = sky+(light-sky)*cover[:,None]
    return train(x,np.clip(rgb/255,0,1).astype('f'),[4,20,16,3],3600,.006)


# Each line gives one program family and alternate phrasings of its purpose.
tasks = """
factorial факториал|факториала|произведение чисел от 1 до n|factorial
fibonacci числа фибоначчи|числа фибоначи|последовательность фибоначчи|fibonacci sequence
is_palindrome палиндром|читается одинаково справа и слева|одинаково в обе стороны|palindrome
is_prime простое число|проверка числа на простоту|делится ли число только на себя и единицу|prime number
binary_search бинарный поиск|двоичный поиск|найти индекс в отсортированном массиве|binary search
bubble_sort сортировка пузырьком|пузырьковая сортировка|bubble sort
unique удалить дубликаты|убрать повторы|оставить уникальные элементы|удаляет повторяющиеся числа|remove duplicates
sort_numbers сортировка массива|отсортировать список|упорядочить числа|сортирует числа|sort array
average среднее арифметическое|среднее значение|среднего по списку|average of numbers
reverse_text перевернуть строку|развернуть текст|строка в обратном порядке|reverse string
total сумма элементов массива|сумма чисел списка|сложить все элементы|суммирует числа массива|sum array
is_even проверка четности|четное ли число|определяет четное число|even number
add сумма двух чисел|сложить два числа|сложение чисел|add two numbers
multiply произведение двух чисел|умножить два числа|умножение|multiply numbers
gcd наибольший общий делитель|алгоритм евклида|нод двух чисел|greatest common divisor
lcm наименьшее общее кратное|нок двух чисел|least common multiple
vowels подсчет гласных|посчитать гласные буквы|сколько гласных в строке|count vowels
words подсчитать слова в строке|считает количество слов|число слов текста|word count
anagram анаграммы|проверка строк на анаграмму|одинаковый набор букв|check anagrams
maximum максимум массива|самый большой элемент|наибольшее число списка|largest number
minimum минимум массива|наименьшее число в списке|самый маленький элемент|smallest number
primes решето эратосфена|все простые числа до n|список простых чисел|prime numbers up to n
brackets баланс скобок|проверка скобочной последовательности|правильно ли расставлены скобки|balanced brackets
flatten вложенные списки в плоский|развернуть вложенный массив|сгладить список|flatten array
pairs сумма двух элементов равна цели|найти пару с заданной суммой|two sum
median медиана|медиану массива|середина упорядоченного списка|median of numbers
quicksort быстрая сортировка|сортировка хоара|quick sort|quicksort
frequency частота символов|посчитать каждую букву|сколько раз встречается каждый символ|character frequencies
linear линейный поиск|индекс элемента в массиве|первое вхождение элемента|linear search
merge объединить отсортированные массивы|слияние двух списков|merge sorted arrays
digits сумма цифр числа|сложить цифры числа|sum of digits
convert конвертер температур|перевод из цельсия в фаренгейты|celsius to fahrenheit
other прогноз погоды|время|напиши музыку|создать бота|помоги придумать проект|не знаю|пример|скажи привет|случайная программа|как дела|ничего|тест|сделай красиво|переведи текст|напиши рассказ|какая столица|числа|массив|задача|подключение базы данных|обучение сети
"""


def features(text):
    v = np.zeros(1536,'f')
    for word in re.findall('[a-zа-я0-9]+',text.lower().replace('ё','е')):
        word = '^'+word+'$'
        for i in range(len(word)-2):
            a,b,c = map(ord,word[i:i+3])
            v[(a*65537+b*257+c)%len(v)] += 1
    return v


def coder():
    labels, x, y = [], [], []
    for line in tasks.strip().splitlines():
        task, examples = line.split(' ',1)
        labels.append(task)
        for sample in examples.split('|'):
            for j in range(14):
                words = sample.split()
                if j%3==0:
                    i = rng.integers(len(words))
                    words[i] = words[i][:-1] + rng.choice(['а','е','у','ом','ы',''])
                v = features(' '.join(words))
                v[rng.random(len(v))<.08] = 0
                x.append(v)
                y.append(len(labels)-1)
    x = np.stack(x)
    idf = np.log(1+len(x)/(1+(x>0).sum(axis=0))).astype('f')
    x *= idf
    # Retain only observed features to keep the embedded network small.
    keep = np.where(x.any(axis=0))[0]
    x = x[:,keep]
    x /= np.maximum(1,np.linalg.norm(x,axis=1,keepdims=True))
    weights = train(x,np.eye(len(labels),dtype='f')[y],[len(keep),48,len(labels)],550,.012,True)
    return dict(labels=labels,keep=keep.tolist(),idf=idf[keep].tolist(),layers=weights)


print(json.dumps(dict(sky=sky(),coder=coder()),separators=(',',':'),default=float))
