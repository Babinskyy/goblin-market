# Goblin Market

Gra ekonomiczna dla 2–4 osób. Zdobądź najwięcej prestiżu w 8 rundach. Wszyscy grają do końca, a liderzy z równym wynikiem dzielą zwycięstwo. Wymaga Node.js 24. Bez instalacji zależności.

```sh
node server.js
```

Otwórz [grę na tym komputerze](http://127.0.0.1:3000). Serwer domyślnie nasłuchuje tylko na interfejsie lokalnym.

## Tryby testowania

- **Jeden komputer** — wybierz liczbę osób i rozpocznij partię. Możesz samodzielnie wykonać ruchy wszystkich graczy. Nagłówek wskazuje, kto steruje. Ruchy i odpowiedzi na oferty odbywają się kolejno bez limitu czasu. Przed planowaniem przekaż sterowanie wskazanej osobie i odwróć wzrok.
- **Pokój** — gospodarz tworzy pokój i podaje kod. Każdy kolejny gracz otwiera adres w nowej, pustej karcie i wpisuje kod oraz imię. Wszyscy oznaczają gotowość, a gospodarz rozpoczyna grę. Na ruch jest 90 sekund, na każdy etap otwartej oferty 20 sekund. Intrygi i rozliczenie mają wspólny zegar dla wszystkich graczy. Po wyczerpaniu czasu niezatwierdzone plany przepadają. Odświeżenie tej samej karty zachowuje miejsce.
- **Zaufana sieć lokalna** — aby grać na kilku urządzeniach, uruchom serwer poleceniem `HOST=0.0.0.0 node server.js` i użyj adresu IP komputera gospodarza z portem 3000. To testowy serwer HTTP bez szyfrowania. Nie wystawiaj go do internetu.

Stan pokoi jest przechowywany w pamięci procesu. Po około dwóch minutach nieobecności wszystkich aktywnych graczy pokój wygasa. Odejście z lobby nie zwalnia miejsca. W razie utraty karty przed startem utwórz nowy pokój.

## Pierwsza runda

Przycisk **?** obok nazwy fazy otwiera krótką ściągę. W pokoju zegar biegnie także wtedy, gdy czytasz pomoc.

1. **Taktyka.** Sprawdź dwie wyprawy, kontrakt i wydarzenie rundy (większy prestiż, łatwiejszy cel lub dodatkowe złoto). Gwiazdki oznaczają prestiż. Wybierz dochód, który otrzymasz po ostatnim wyborze.
2. **Rekrutacja.** Kup postać za złoto lub zakończ zakupy. Każdy zakup otwiera kolejny obieg dla wszystkich.
3. **Handel.** Wystaw ofertę, pomiń ruch lub zgłoś gotowość do zakończenia fazy. Do licytacji potrzeba minimum trzech osób. Najpierw zapisz zmienioną propozycję, dopiero potem ją zatwierdź.
4. **Intrygi.** Każdej postaci możesz przydzielić jedno zadanie. Postacie w obozie odpoczywają za darmo. Pozostałe zużywają żywność. Za udział w kontrakcie cały gang płaci podaną ilość metalu, również w przypadku porażki. Plany są tajne do ostatniego zatwierdzenia.
5. **Rozliczenie.** Warta blokuje jedną wrogą intrygę. Sabotaż odejmuje 2 siły tam, gdzie rywal ma jej najwięcej (przy remisie od lewej). Decyduje kolejność graczy, następnie postaci w gangu. Talenty mogą zmienić te wartości. Każdy cel nagradza jedyny najsilniejszy gang, jeśli osiągnął minimum. Przy remisie liderów łup przepada. Na końcu złodzieje zabierają po 1 sztuce złota, a szczury po 3, także z nowych łupów. Do następnej rundy przechodzą najwyżej 2 porcje żywności.

## Weryfikacja

```sh
node --test --test-isolation=none
node check-http.js
```

Druga komenda wymaga działającego serwera na domyślnym porcie. Tworzy sześć tymczasowych partii i sprawdza ich zakończenie oraz ponowienie akcji. Parametry rozgrywki i katalog postaci znajdziesz w `rules.js`, rozliczenie w `resolution.js`, a przebieg partii w `game.js`.

[PRD 0.3](Goblin_Market_PRD.md) opisuje historyczny prototyp z bitwami. Balans nowych zasad wymaga testów z graczami.
