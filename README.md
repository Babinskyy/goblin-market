# Goblin Market

Prototyp reguł według [PRD 0.3](Goblin_Market_PRD.md) dla 2–4 osób. Wymaga Node.js 24. Bez instalacji zależności.

```sh
node server.js
```

Otwórz [grę na tym komputerze](http://127.0.0.1:3000). Serwer domyślnie nasłuchuje tylko na interfejsie lokalnym.

## Tryby testowania

- **Jeden komputer** — wybierz liczbę osób i rozpocznij partię. Możesz samodzielnie wykonać ruchy wszystkich graczy. Nagłówek wskazuje, kto steruje. Ruchy i odpowiedzi na oferty odbywają się kolejno bez limitu czasu. Wspólny ekran nie zapewnia prywatności.
- **Pokój** — gospodarz tworzy pokój i podaje kod. Każdy kolejny gracz otwiera adres w nowej, pustej karcie i wpisuje kod oraz imię. Wszyscy oznaczają gotowość, a gospodarz rozpoczyna grę. Na ruch jest 90 sekund, na każdy etap otwartej oferty 20 sekund. Odświeżenie tej samej karty zachowuje miejsce.
- **Zaufana sieć lokalna** — aby grać na kilku urządzeniach, uruchom serwer poleceniem `HOST=0.0.0.0 node server.js` i użyj adresu IP komputera gospodarza z portem 3000. To testowy serwer HTTP bez szyfrowania. Nie wystawiaj go do internetu.

Stan pokoi jest przechowywany w pamięci procesu. Po około dwóch minutach nieobecności wszystkich aktywnych graczy pokój wygasa. Odejście z lobby nie zwalnia miejsca. W razie utraty karty przed startem utwórz nowy pokój.

## Pierwsza runda

1. Obejrzyj targ i wybierz dochód. Wypłata następuje po ostatnim wyborze.
2. Kup jednostkę lub zakończ zakupy. Każdy zakup otwiera kolejny obieg dla wszystkich.
3. W handlu wystaw ofertę, pomiń ruch lub zgłoś gotowość do zakończenia fazy. Do sprawdzenia licytacji potrzeba minimum trzech osób. Najpierw zapisz zmienioną propozycję, dopiero potem ją zatwierdź.
4. Przeciągnij jednostkę na pole, a sprzęt z magazynu na jednostkę. Możesz też wybrać jednostkę i skorzystać z list. Zajęte pole oznacza zamianę miejsc, a zajęty sprzęt zmienia właściciela. Sprawdź koszt żywności. Wycofana jednostka może zostać na polu formacji. W pokoju priorytet 1 oznacza największą ochronę przed automatycznym wycofaniem przy braku żywności po upływie czasu.
5. Ostatnie zatwierdzenie automatycznie rozlicza wszystkie bitwy. Pod panelem ruchu rozwiń raport. Wpisy leczenia pokazują moc efektu przed ograniczeniem zdrowia do maksimum. Wyłączenie trwa do końca bitwy, trwała strata dotyczy tylko przegranego.

## Weryfikacja

```sh
node --test --test-isolation=none
node check-http.js
```

Druga komenda wymaga działającego serwera na domyślnym porcie. Tworzy sześć tymczasowych partii i sprawdza ich zakończenie oraz ponowienie akcji. Parametry rozgrywki i katalog jednostek znajdziesz w `rules.js`, efekty walki w `battle.js`, a przebieg partii w `game.js`.

Zakres prototypu obejmuje tekstowe raporty i historię. Docelowa oprawa, animacje, dźwięk, pełna telemetria oraz walidacja balansu z ludźmi pozostają na kolejne etapy.
