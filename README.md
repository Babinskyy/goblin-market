# Goblin Market

Gra ekonomiczna dla 2–4 osób. Zdobądź najwięcej prestiżu w 8 rundach. Wszyscy grają do końca, a liderzy z równym wynikiem dzielą zwycięstwo. Wymaga Node.js 24. Bez instalacji zależności.

```sh
node server.js
```

Otwórz [grę na tym komputerze](http://127.0.0.1:3000). Serwer domyślnie nasłuchuje tylko na interfejsie lokalnym.

## Tryby testowania

- **Jeden komputer** — wybierz liczbę osób i rozpocznij partię. Możesz samodzielnie wykonać ruchy wszystkich graczy. Nagłówek wskazuje, kto steruje. Ruchy i odpowiedzi na oferty odbywają się kolejno bez limitu czasu. Przed planowaniem przekaż sterowanie wskazanej osobie i odwróć wzrok.
- **Pokój** — gospodarz tworzy pokój i podaje kod. Każdy kolejny gracz otwiera adres w nowej, pustej karcie i wpisuje kod oraz imię. Wszyscy oznaczają gotowość, a gospodarz rozpoczyna grę. Na ruch jest 90 sekund, na każdy etap otwartej oferty 20 sekund. Planowanie i rozliczenie mają wspólny zegar dla wszystkich graczy. Po wyczerpaniu czasu niezatwierdzone plany przepadają. Odświeżenie tej samej karty zachowuje miejsce.
- **Zaufana sieć lokalna** — aby grać na kilku urządzeniach, uruchom serwer poleceniem `HOST=0.0.0.0 node server.js` i użyj adresu IP komputera gospodarza z portem 3000. To testowy serwer HTTP bez szyfrowania. Nie wystawiaj go do internetu.

Stan pokoi jest przechowywany w pamięci procesu. Po około dwóch minutach nieobecności wszystkich aktywnych graczy pokój wygasa. Odejście z lobby nie zwalnia miejsca. W razie utraty karty przed startem utwórz nowy pokój.

## Wybór przywódcy

Przed pierwszą rundą każdy dostaje dwie losowe karty z puli ośmiu. Pary nie mają wspólnych kart. Kliknij „Wybierz” przy jednym przywódcy, aby zachować go przez całą partię. W pokoju wszyscy wybierają równocześnie. Po 90 sekundach graczom bez wyboru przypada pierwsza karta. Na wspólnym komputerze kolejno odsłaniajcie swoje pary bez limitu czasu.

W trakcie gry możesz rozwinąć obóz rywala, żeby przeczytać opis jego zdolności. Ruda Złomiara i Stary Wiedźmiarz korzystają z przycisków podczas planowania. Wymiana Rudy jest natychmiastowa. Ochrona Wiedźmiarza działa po zatwierdzeniu planu i zużywa się dopiero po anulowaniu sabotażu, który odebrałby siłę. Pozostałe zdolności działają automatycznie. Ceny, dochody i siła wypraw na ekranie uwzględniają premie.

## Pierwsza runda

Przycisk **?** obok nazwy fazy otwiera krótką ściągę. W pokoju zegar biegnie także wtedy, gdy czytasz pomoc.

1. **Taktyka.** Zaczynasz z 9 sztukami złota i darmowym goblinem sługą. Ma 1 siły, zużywa 1 żywności na zadanie i nie ma talentu. Zajmuje jedno miejsce w obozie. Możesz nim handlować, ale nie kupisz go na targu. Sprawdź trzy wyprawy oraz wydarzenie rundy (większy prestiż, łatwiejszy cel lub dodatkowe złoto). Gwiazdki oznaczają prestiż. Wybierz dochód, który otrzymasz po ostatnim wyborze.
2. **Rekrutacja.** Kup jedną postać albo oszczędzaj. Klatek jest tyle, ilu graczy. Na targu każdy typ postaci występuje najwyżej raz. Po zakupie klatka pozostaje pusta do następnej rundy. Pierwszy targ oferuje wojownika i padlinożercę po 8 złota. Przy trzech graczach dochodzi szczur za 7, a przy czterech także hobgoblin za 10. Ceny spadają o 1 złota co rundę. Po trzech rundach niesprzedana postać znika. W obozie mieści się sześć postaci.
3. **Handel.** Wystaw ofertę, pomiń ruch lub zgłoś gotowość do zakończenia fazy. Do licytacji potrzeba minimum trzech osób. Najpierw zapisz zmienioną propozycję, dopiero potem ją zatwierdź.
4. **Planowanie.** Każdej postaci możesz przydzielić jedno zadanie. Postacie w obozie odpoczywają za darmo. Pozostałe zużywają żywność. Trzecia wyprawa kosztuje dodatkowo 1 lub 2 metalu za gang. Na każdej wyprawie można wydać jeszcze 1 metalu za +2 siły, raz na gang. Wszystkie koszty ponosisz również w przypadku porażki. Plany są tajne do ostatniego zatwierdzenia.
5. **Rozliczenie.** W obu trybach masz 90 sekund na ręczne przeglądanie wyników. W pokoju każdy klika „Gotowy” w swoim tempie, a na wspólnym komputerze wystarczy jedno potwierdzenie. Po upływie czasu lub po potwierdzeniu przez wszystkich rozpoczyna się następna runda. Wyniki można ponownie przejrzeć w raporcie. Warta blokuje jedną próbę kradzieży lub sabotażu. Sabotaż odejmuje 2 siły tam, gdzie rywal ma jej najwięcej (przy remisie od lewej). Decyduje kolejność graczy, następnie postaci w gangu. Talenty mogą zmienić te wartości. Każdy cel nagradza jedyny najsilniejszy gang, jeśli osiągnął minimum. Przy remisie liderów łup przepada. Na końcu złodzieje zabierają po 1 sztuce złota, a szczury po 2, także z nowych łupów. Jeden gang może stracić przez kradzieże najwyżej 2 złota w rundzie. Do następnej rundy przechodzą najwyżej 2 porcje żywności.

## Dochody i oszczędzanie

| Taktyka | Złoto | Żywność | Metal |
| --- | ---: | ---: | ---: |
| Karawana | 3 | 2 | 0 |
| Polowanie | 1 | 5 | 0 |
| Zbieranie złomu | 1 | 1 | 2 |

Złoto i metal przechodzą między rundami bez limitu. Po wyborze karawany i zakupie wojownika za 8 złota zostają 4. Po trzech kolejnych karawanach masz 13 złota, więc do zakupu trolla za 14 brakuje jeszcze jednej sztuki, jeśli pominąć łupy, kradzieże, przeceny i handel. Troll potrzebuje 3 żywności, więc do jego wysłania po karawanie potrzebujesz jeszcze porcji z zapasu.

## Weryfikacja

```sh
node --test --test-isolation=none
node check-http.js
```

Druga komenda wymaga działającego serwera na domyślnym porcie. Tworzy sześć tymczasowych partii i sprawdza ich zakończenie oraz ponowienie akcji. Parametry rozgrywki i katalog postaci znajdziesz w `rules.js`, rozliczenie w `resolution.js`, a przebieg partii w `game.js`.

Polecenie `node scripts/simulate.mjs 500` rozgrywa po 500 partii dla 2, 3 i 4 graczy bez handlu między gangami. Po pierwszym zakupie gracze wybierają najtańszą postać, najdroższą dostępną za posiadane złoto albo do końca szóstej rundy oszczędzają na postacie o cenie bazowej od 12 złota, korzystając także z przecen. Kolumna `second` pokazuje średnią rundę drugiego zakupu, przyjmując 9 w razie braku zakupu. Symulacja losuje plany i wybiera wysoko oceniane wyprawy, nie przewiduje ruchów przeciwników.

[PRD 0.3](Goblin_Market_PRD.md) opisuje historyczny prototyp z bitwami. Balans nowych zasad wymaga testów z graczami.
