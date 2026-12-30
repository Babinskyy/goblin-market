# Goblin Market

Gra ekonomiczna dla 2–4 osób. Zdobądź najwięcej prestiżu w 8 rundach. Wszyscy grają do końca, a liderzy z równym wynikiem dzielą zwycięstwo. Wymaga Node.js 24. Bez instalacji zależności.

```sh
node server.js
```

Otwórz [grę na tym komputerze](http://127.0.0.1:3000). Serwer domyślnie nasłuchuje tylko na interfejsie lokalnym.

## Tryby testowania

- **Jeden komputer** — wybierz liczbę osób i rozpocznij partię. Możesz samodzielnie wykonać ruchy wszystkich graczy. Nagłówek wskazuje, kto steruje. Ruchy i odpowiedzi na oferty odbywają się kolejno bez limitu czasu. Przed planowaniem przekaż sterowanie wskazanej osobie i odwróć wzrok.
- **Pokój** — gospodarz tworzy pokój i podaje kod. Każdy kolejny gracz otwiera adres w nowej, pustej karcie i wpisuje kod oraz imię. Wszyscy oznaczają gotowość, a gospodarz rozpoczyna grę. Na ruch jest 90 sekund, na każdy etap otwartej oferty 20 sekund. Taktyka, planowanie i rozliczenie mają wspólny zegar dla wszystkich graczy. Po wyczerpaniu czasu niezatwierdzone plany przepadają. Odświeżenie tej samej karty zachowuje miejsce.
- **Zaufana sieć lokalna** — aby grać na kilku urządzeniach, uruchom serwer poleceniem `HOST=0.0.0.0 node server.js` i użyj adresu IP komputera gospodarza z portem 3000. To testowy serwer HTTP bez szyfrowania. Nie wystawiaj go do internetu.

Stan pokoi jest przechowywany w pamięci procesu. Po około dwóch minutach nieobecności wszystkich aktywnych graczy pokój wygasa. Odejście z lobby nie zwalnia miejsca. W razie utraty karty przed startem utwórz nowy pokój.

## Gra przez internet na Netlify

Użyj zespołu z planem kredytowym Free i dostępem do [Netlify Server](https://docs.netlify.com/build/server/). Konto Legacy możesz zachować dla innych projektów.

1. Sprawdź projekt lokalnie poleceniami `npm test` i `npm run build`. Test serwera otwiera tymczasowy port na 127.0.0.1. Build odtwarza katalog `dist/` z listy w `public-files.js`.
2. Po umieszczeniu zmian w zdalnym repozytorium wybierz w Netlify **Add new project → Import an existing project**. Połącz repozytorium i wybierz gałąź z przygotowanymi zmianami.
3. Zostaw katalog główny repozytorium jako bazę. Sprawdź ustawienia z `netlify.toml` — Node.js 24, polecenie `node scripts/build.mjs`, katalog publikacji `dist`. Nie trzeba dodawać sekretów ani podpinać bazy danych.
4. Uruchom wdrożenie i sprawdź w logu, czy Netlify wykryło `netlify/server/index.mjs`. Samo przesłanie katalogu `dist` udostępni tylko frontend. Serwer obsługuje `POST /api`, a CDN udostępnia pliki gry.
5. Otwórz adres HTTPS na dwóch urządzeniach. Utwórz pokój, dołącz z drugiego urządzenia, zaznacz gotowość obu osób i rozpocznij partię. Odśwież tę samą kartę i sprawdź, czy gracz wraca na swoje miejsce.

**Ograniczenia playtestów.** Serwer działa w pojedynczej instancji Small we Frankfurcie. Restart lub nowe wdrożenie może usunąć wszystkie pokoje. Zaplanuj publikacje między partiami. Kod pokoju udostępniaj tylko uczestnikom.

Serwer dopuszcza do 100 pokoi. Na Netlify jedno IP może w ciągu minuty wysłać 600 żądań API, w tym do 10 prób utworzenia pokoju i 30 prób dołączenia. Gracze korzystający z tego samego publicznego IP dzielą limit. Liczniki są w pamięci procesu. Nie chronią przed naliczeniem kosztu ruchu przez platformę. Zużycie kredytów sprawdzaj w panelu Netlify.

Klient pobiera stan co 1,5 s. Po przerwie w połączeniu ponawia odczyt stanu. Jeśli połączenie zniknęło podczas ruchu, sprawdź wynik przed jego ponowieniem. Po wygaśnięciu sesji gra wraca do ekranu startowego.

## Wybór przywódcy

Przed pierwszą rundą każdy dostaje dwie losowe karty z puli ośmiu. Pary nie mają wspólnych kart. Kliknij „Wybierz” przy jednym przywódcy, aby zachować go przez całą partię. W pokoju wszyscy wybierają równocześnie. Po 90 sekundach graczom bez wyboru przypada pierwsza karta. Na wspólnym komputerze kolejno odsłaniajcie swoje pary bez limitu czasu.

W trakcie gry możesz rozwinąć obóz rywala, żeby przeczytać opis jego zdolności. Ruda Złomiara i Stary Wiedźmiarz korzystają z przycisków podczas planowania. Wymiana Rudy jest natychmiastowa. Ochrona Wiedźmiarza działa po zatwierdzeniu planu i zużywa się dopiero po anulowaniu sabotażu, który odebrałby siłę. Pozostałe zdolności działają automatycznie. Ceny, dochody i siła wypraw na ekranie uwzględniają premie.

## Tajne cele osobiste

W każdej partii po wyborze przywódców każdy gracz wybiera jeden z dwóch tajnych kontraktów. Karty się nie powtarzają. Cel i postęp znajdziesz obok zdolności przywódcy. Na wspólnym komputerze rozwiń „Tajny cel” podczas swojej tury i zwiń go przed przekazaniem sterowania. Przy zmianie gracza podgląd zamyka się automatycznie. Po odsłonięciu planu cel jest od razu widoczny.

| Kontrakt | Warunek | Prestiż |
| --- | --- | --- |
| Król złodziei | Ukradnij 4 złota od rywali. Premie z banku się nie liczą. | 2 |
| Kolekcjoner | Miej jednocześnie 4 różne typy postaci, wliczając sługę. | 1 |
| Kupiec | Wymień się z dwoma różnymi graczami. Karta dostępna od 3 graczy. | 1 |
| Samotny wilk | Wygraj 2 wyprawy pojedynczą postacią. | 2 |
| Sabotażysta | Odbierz rywalom siłę sabotażem w 2 różnych rundach. | 2 |
| Zdobywca | Wygraj 2 wyprawy w tej samej rundzie. | 1 |
| Na warcie | Zablokuj wartą łącznie 3 próby kradzieży lub sabotażu. | 2 |
| Łowca trofeów | Wygraj 2 wyprawy z obowiązkową opłatą w metalu. | 2 |

W bilansie ósmej rundy gra ujawnia kontrakty i przyznaje premie.

## Pierwsza runda

Przycisk **?** obok nazwy fazy otwiera krótką ściągę. W pokoju zegar biegnie także wtedy, gdy czytasz pomoc.

1. **Taktyka.** Zaczynasz z 9 sztukami złota i darmowym goblinem sługą. Ma 1 siły, zużywa 1 żywności na zadanie i nie ma talentu. Zajmuje jedno miejsce w obozie. Możesz nim handlować, ale nie kupisz go na targu. Sprawdź trzy wyprawy oraz wydarzenie rundy. Gwiazdki oznaczają prestiż. W pokoju wszyscy wybierają taktykę równocześnie, a na wspólnym komputerze po kolei. Po wyborze rywale widzą tylko status „Gotowy”. Po 90 sekundach w pokoju gracze bez wyboru otrzymują handel z karawaną. Gdy wszyscy są gotowi, gra ujawnia taktyki i wypłaca dochód.
2. **Rekrutacja.** Kup jedną postać albo oszczędzaj. Klatek jest tyle, ilu graczy. Na targu każdy typ postaci występuje najwyżej raz. Po zakupie klatka pozostaje pusta do następnej rundy. Pierwszy targ oferuje wojownika i padlinożercę po 8 złota. Przy trzech graczach dochodzi szczur za 7, a przy czterech także hobgoblin za 10. Ceny spadają o 1 złota co rundę. Po trzech rundach niesprzedana postać znika. W obozie mieści się sześć postaci.
3. **Handel.** W pokoju każdy może równocześnie wystawić własną ofertę i odpowiadać na inne. Każdy ma miejsce na jedną otwartą ofertę. Obiecane zasoby i jednostki są zarezerwowane. „Handluję” pozwala zaproponować inną zapłatę. Po zgłoszeniach jedna akceptacja kończy wymianę, a kontrofertę musi zatwierdzić sprzedający. Przy kilku kupcach następuje licytacja i wybór sprzedającego. Handel kończy się przy pustym stole po gotowości wszystkich albo po 90 sekundach bez ofert. Na wspólnym komputerze gracze nadal przekazują sobie sterowanie bez zegara.
4. **Planowanie.** Każdej postaci możesz przydzielić jedno zadanie. Postacie w obozie odpoczywają za darmo. Pozostałe zużywają żywność. Trzecia wyprawa kosztuje dodatkowo 1 lub 2 metalu za gang. Na każdej wyprawie można wydać jeszcze 1 metalu za +2 siły, raz na gang. Brudny Złomiarz dostaje dodatkowo +1 siły za pierwsze wybrane wzmocnienie w rundzie. Wszystkie koszty ponosisz również w przypadku porażki. Plany są tajne do ostatniego zatwierdzenia.
5. **Rozliczenie.** W obu trybach masz 90 sekund na ręczne przeglądanie wyników. W pokoju każdy klika „Gotowy” w swoim tempie, a na wspólnym komputerze wystarczy jedno potwierdzenie. Po upływie czasu lub po potwierdzeniu przez wszystkich rozpoczyna się następna runda. Wyniki można ponownie przejrzeć w raporcie. Warta blokuje jedną próbę kradzieży lub sabotażu. Sabotaż odejmuje 2 siły tam, gdzie rywal ma jej najwięcej (przy remisie od lewej). Decyduje kolejność graczy, następnie postaci w gangu. Talenty mogą zmienić te wartości. Każdy cel nagradza jedyny najsilniejszy gang, jeśli osiągnął minimum. Przy remisie liderów łup przepada. Na końcu złodzieje zabierają po 1 sztuce złota, a szczury po 2, także z nowych łupów. Jeden gang może stracić przez kradzieże najwyżej 2 złota w rundzie. Do następnej rundy przechodzą najwyżej 2 porcje żywności, a u Kła Kucharza 3.

## Trudne wyprawy

Od pierwszej rundy gra losuje jedną z trzech trudnych wypraw.

| Wyprawa | Minimalna siła | Koszt w metalu | Złoto | Prestiż |
| --- | ---: | ---: | ---: | ---: |
| Przemyt broni | 5 | 1 | 2 | 3 |
| Napad na bank | 6 | 1 | 3 | 4 |
| Budowa murów | 7 | 2 | 2 | 5 |

## Wydarzenia rundy

Na początku rundy gra losuje jedno wydarzenie. Zmiany cen, progów siły i nagród widać od razu na kartach. Premie z wydarzeń sumują się z talentami postaci i zdolnościami przywódców.

| Wydarzenie | Efekt |
| --- | --- |
| Wielki głód | Po rozliczeniu przepada cała pozostała żywność, także zdobyta na wyprawie. |
| Dzień targowy | Każda postać na targu kosztuje o 2 złota mniej tylko w tej rundzie. |
| Noc złodziei | Bank dopłaca 1 złota za każdą udaną kradzież. Limit strat ofiary pozostaje bez zmian. |
| Strajk ochrony | Każda postać na warcie blokuje dodatkową próbę. |
| Goblińska uczta | W każdym gangu pierwsza postać z przydzielonym zadaniem nie zużywa żywności. Jeśli wróci do obozu, premia przechodzi na następną w kolejności przydziału. |
| Złomowisko | Wzmocnienie metalem daje +3 siły, a pierwsze wybrane wzmocnienie Brudnego Złomiarza +4. |
| Łowcy nagród | Za każdą wygraną wyprawę, w której pokonasz lidera z początku rundy, dostajesz +1 prestiżu. Przy remisie na szczycie gra pomija to wydarzenie w losowaniu. |
| Czarny rynek | Obie strony pierwszej udanej wymiany w rundzie dostają po 1 złota z banku. |
| Gęsta mgła | Każdy sabotaż odbiera o 1 siły mniej. Próg każdej wyprawy spada o 1. |
| Wielka gonitwa | Wyprawa z najniższym progiem siły daje +2 prestiżu. |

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
