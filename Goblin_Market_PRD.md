# Goblin Market — Product Requirements Document (PRD)

| Pole | Wartość |
| --- | --- |
| Projekt | Goblin Market (nazwa robocza) |
| Wersja | 0.3 |
| Data | 2026-12-29 |
| Status | Koncepcja / specyfikacja prototypu do walidacji |
| Gatunek | Turowa gra ekonomiczna z automatycznymi bitwami, multiplayer, pixel art |
| Docelowa liczba graczy | 2–4 osoby |
| Docelowy czas partii | 20–25 minut |
| Platforma MVP | PC ze sterowaniem myszą (roboczo) |

> Wygrywa ostatni gracz, który pozostanie w grze. Na targu kupujesz gobliny po podanej cenie. Przy stole handlowym to ty decydujesz, czyja zapłata najbardziej ci się przyda.

Dokument opisuje MVP przed implementacją i testami. Liczby dotyczące balansu, czasu i pojemności są parametrami startowymi. Rozdział 19 odróżnia wymagania od roboczych rozstrzygnięć.

## 1. Wizja produktu

Od dwóch do czterech watażków kupuje na wspólnym targu gobliny, trolle, orki i innych niewolników. Przed sprzedażą każdy z nich siedzi w klatce. Po zakupie staje się własnością gracza i jest mu bezwarunkowo wierny aż do śmierci albo zmiany właściciela. Można go uzbroić, wysłać do walki lub odsprzedać rywalowi. W MVP nie ma mechaniki buntu, morale ani wynagrodzeń.

Wygrywa gracz, którego watażka jako jedyny przeżyje. Dopóki watażka żyje, nawet po utracie całej armii można wrócić na targ. Złoto pozwala wykupić goblina sprzed nosa rywalowi, żywność decyduje o liczebności oddziału, a metal o jego wyposażeniu. Ten sam rywal, który dziś kupuje od ciebie żywność, może za chwilę wystawić przeciwko tobie wykarmioną nią armię.

### 1.1. Grupa docelowa

Gra dla grup znajomych lubiących turowe gry ekonomiczne, negocjacje, budowanie synergii i automatyczne bitwy. Decyzje gracza dotyczą gospodarki, składu i ustawienia armii. W trakcie starcia gracz obserwuje skutki swoich decyzji.

### 1.2. Filary projektowe

| Filar | Konsekwencja dla projektu |
| --- | --- |
| Wspólna kolejka | Widać, kto działa i kto będzie następny. Pierwszeństwo zmienia się co rundę. |
| Dwa sposoby zakupu | Na targu płaci się cenę z klatki. W handlu z graczami można negocjować zapłatę. |
| Presja strat | Śmierć goblina i utrata zapasów wpływają na możliwości w kolejnej rundzie. |
| Swoboda strategii | Gracz może zmienić skład armii w odpowiedzi na rynek i ruchy rywali. |
| Czytelna walka | Losowanie ustala przeciwnika. Po ustawieniu armii przebieg bitwy wynika z reguł symulacji. |
| Mała skala | Jedna arena, trzy zasoby, małe oddziały, brak trwałej progresji między partiami. |

## 2. Struktura partii

### 2.1. Stan początkowy i kolejność

- Prywatne lobby dla 2–4 osób. Gospodarz uruchamia grę, gdy wszyscy obecni są gotowi. Skład zostaje zamknięty.
- Każdy zaczyna z własnym watażką (roboczo 12 HP), dwoma wiernymi goblinami wojownikami bez sprzętu i pustymi zapasami. Pierwszy dochód trafia do graczy przed pierwszym zakupem.
- Obóz ma 6 pól formacji i 4 pola rezerwy. Magazyn gracza mieści 12 przedmiotów łącznie z założonymi. Każda jednostka ma jedno miejsce na przedmiot.
- Serwer losuje kolejność miejsc raz na początku partii. Na początku każdej kolejnej rundy pierwszeństwo przechodzi do następnego aktywnego miejsca po poprzednim pierwszym, nawet jeśli ten odpadł. Wyeliminowane miejsca są pomijane.
- **Runda** obejmuje wszystkie fazy aż do rozliczenia bitew. **Tura** to ruch jednej osoby w fazie. **Obieg** kończy się, kiedy kolejka przejdzie raz przez uprawnionych graczy. Każdą fazę turową rozpoczyna ten sam pierwszy gracz rundy.

Przykład dla miejsc A, B, C, D. W rundzie 1 kolejność to A → B → C → D. Jeśli B odpada, w rundzie 2 kolejność to C → D → A, w rundzie 3 D → A → C.

### 2.2. Pętla rundy

| Faza | Przebieg | Warunek przejścia |
| --- | --- | --- |
| 1. Taktyka | Serwer aktualizuje klatki. Każdy po kolei wybiera jedno zajęcie. | Po ostatnim wyborze wszyscy jednocześnie otrzymują dochód. |
| 2. Rekrutacja | Jeden zakup albo zakończenie zakupów we własnej turze. | Wszyscy aktywni gracze zakończyli zakupy przy tej samej ofercie targu. |
| 3. Handel | Kolejne osoby wystawiają oferty. Na aktualną ofertę odpowiadają wszyscy zainteresowani. | Gotowość lub bezczynność według §5.4. |
| 4. Przygotowanie | Serwer losuje i ogłasza pary. Gracze po kolei przygotowują oddziały, wytwarzają sprzęt i zatwierdzają ustawienie. | Wszyscy zakończyli przygotowania, a walczący zablokowali formacje. |
| 5. Bitwy | Serwer ujawnia armie i symuluje pojedynki równolegle. | Wszystkie walki zakończone. |
| 6. Rozliczenie | Serwer rozlicza straty, łupy i eliminacje razem dla całej rundy. | Koniec partii albo rotacja pierwszeństwa i następna runda. |

Nie ma limitu rund ani wspólnego zegara całej rundy. Czas 20–25 minut pozostaje hipotezą do sprawdzenia osobno dla każdej liczby graczy. Zasady zastępcze przy braku aktywności opisuje §13.2.

## 3. Ekonomia

### 3.1. Zasoby i źródła

| Zasób | Dochód bazowy / rundę | Zastosowanie |
| --- | ---: | --- |
| Złoto | 5 | Zakup jednostek, transakcje, awaryjne zaopatrzenie. |
| Żywność | 3 | Wystawianie jednostek do najbliższej bitwy. |
| Metal | 1 | Produkcja trwałego wyposażenia. |

W fazie taktyki każdy jawnie wybiera jedno zajęcie. Kilku graczy może wybrać to samo. Do ostatniej decyzji salda pozostają bez zmian.

| Zajęcie | Bonus | Całkowity dochód (złoto / żywność / metal) |
| --- | --- | --- |
| Handel z karawaną | +3 złota | 8 / 3 / 1 |
| Polowanie | +3 żywności | 5 / 6 / 1 |
| Zbieranie złomu | +2 metalu | 5 / 3 / 3 |

Dochód nie zależy od liczby wygranych bitew. Zasoby są całkowite i nie mogą przyjmować wartości ujemnych. Niewydane złoto i metal przechodzą do kolejnej rundy. Po zakończeniu bitwy można zachować maksymalnie 2 niewykorzystane jednostki żywności. Nadmiar przepada.

### 3.2. Żywność i rezerwa

Każda jednostka ma koszt wyżywienia 1–3. Żywność jest pobierana raz, w chwili zatwierdzenia armii do bitwy, wyłącznie za aktywne jednostki. Jednostki w rezerwie nie generują kosztów i nie uczestniczą w walce. Wyposażenie nie zmienia kosztu żywności w MVP.

Jeżeli armia nie mieści się w budżecie, interfejs pokazuje deficyt i nie pozwala zatwierdzić nieprawidłowej formacji. Gracz może przed walką kupić od NPC maksymalnie 2 racje żywności za 2 złota każda. Może również wystawić mniej jednostek. Jeśli stać go na wystawienie choć jednej jednostki, musi to zrobić. Gdy nie stać go na żadną lub obóz jest pusty, zatwierdza pustą formację.

### 3.3. Ograniczenia i przepływ gospodarki

W każdej rundzie dochód tworzy nowe zasoby. Rekrutacja, crafting, awaryjne zakupy i konsumpcja usuwają zasoby. Handel PvP jedynie przenosi zasoby między graczami. Nie ma kredytów, odsetek, dodatkowego dochodu za serię zwycięstw ani możliwości odsprzedaży przedmiotów do NPC.

Wszystkie zakupy niewolników od handlarza odbywają się w rekrutacji. W przygotowaniu można dokupić wyłącznie racje. Pełny obóz blokuje dalsze zakupy do czasu zwolnienia miejsca przez handel lub straty. Można sprzedać ostatnią jednostkę. Pusty obóz naraża watażkę na porażkę bez walki.

## 4. Wspólny targ niewolników

### 4.1. Klatki i ceny

Na targu stoi sześć klatek. W każdej siedzi jeden konkretny niewolnik z widoczną ceną w złocie. Wszyscy widzą ten sam targ. Przed wypłatą dochodu gracze mogą obejrzeć klatki i zaplanować taktykę.

- Zakup natychmiast opróżnia klatkę. Handlarz wprowadza kolejnego niewolnika jeszcze przed przekazaniem kolejki. Nowa cena obowiązuje od razu.
- Na początku kolejnej rundy niesprzedany niewolnik tanieje o 2 złota, do minimum danego typu. Cena wynosi `max(minimum, cena bazowa − 2 × wiek)`. Wiek liczymy od rundy umieszczenia w klatce, również dla uzupełnień.
- Po trzech rundach ekspozycji handlarz wymienia niesprzedanego niewolnika. Pozostałe klatki zachowują zawartość. Brak indywidualnego odświeżania.
- Serwer tasuje talię z rozdziału 7 i dobiera z niej kolejne typy jednostek. Po wyczerpaniu tasuje nową talię. Każdy egzemplarz ma unikalne ID. Żaden sprzedany ani zabity niewolnik nie wraca w ten sposób na targ.

### 4.2. Kolejka rekrutacji

Zaczyna pierwszy gracz rundy. W swojej turze może wykonać jedną z dwóch akcji.

1. **Kup** — gracz wybiera klatkę. Serwer sprawdza kolejkę, ID niewolnika, cenę, złoto i miejsce w obozie. W jednej operacji pobiera zapłatę, przenosi własność, uzupełnia klatkę, zeruje status zakończenia zakupów u wszystkich graczy i przekazuje turę następnemu graczowi.
2. **Zakończ zakupy** — gracz rezygnuje z zakupu przy obecnej ofercie targu. Przycisk pozostaje dostępny przy braku złota lub miejsca.

Kolejka krąży po wszystkich aktywnych graczach. **Handel rozpoczyna się dopiero wtedy, gdy wszyscy aktywni gracze kolejno wybiorą „Zakończ zakupy” bez żadnego zakupu po drodze.** Po każdym zakupie każdy gracz, również kupujący, ponownie decyduje w swojej turze. Nikt nie może przebić ceny w klatce ani kupować poza kolejką.

Przykład z ceną 15 złota spoza roboczej tabeli balansu. A ma 20 złota, kupuje i zostaje mu 5. B kupuje nowego goblina. C wybiera „Zakończ zakupy”, po czym D kupuje. W klatce pojawia się goblin, którego chce C. Jeśli A i B zakończą zakupy, C może go kupić. Po zakupie C handel rozpocznie się, jeśli D, A, B i C kolejno wybiorą „Zakończ zakupy”.

## 5. Handel między graczami

### 5.1. Kolejność i przedmiot wymiany

Pierwszy gracz rundy otrzymuje prawo wystawienia jednej publicznej oferty. Może też kliknąć **Pomiń kolejkę**. Po zamknięciu oferty lub pominięciu ruch przechodzi dalej. Kolejki powtarzają się, dopóki trwa handel. Pominięcie pozwala wrócić w następnym obiegu. W danej chwili na stole jest najwyżej jedna oferta. Brak limitu dwóch wymian na gracza.

Sprzedający określa **Oddaję** i **Oczekuję**. Każda strona może zawierać niewolników dowolnego gatunku, zasoby lub ich kombinację. Dopuszczalne są też wymiany goblin za goblina i zasoby za zasoby. Zasoby podaje się w dodatnich liczbach całkowitych. Niewolnika na sprzedaż wskazuje się po ID, a w żądaniu można wskazać typ jednostki i liczbę. Kupujący wskazuje konkretne egzemplarze przy akceptacji. Obie strony muszą coś przekazać. Wykluczone są kredyt, prezenty i handel wyposażeniem.

### 5.2. Od publikacji do wyboru kupca

| Etap | Zachowanie serwera i graczy |
| --- | --- |
| Zgłoszenia · 20 s | Serwer blokuje sprzedawany pakiet. Pozostali mogą zaakceptować warunki początkowe albo odmówić. Akceptacja rezerwuje zapłatę. Pierwsze zgłoszenie nie zamyka okna. Gdy odpowiedzą wszyscy, etap kończy się wcześniej. |
| Brak chętnych | Oferta wygasa. Towar zostaje u sprzedającego. |
| Jeden chętny | Po zamknięciu zgłoszeń dochodzi do wymiany na opublikowanych warunkach. To zwykła ścieżka w partii dwuosobowej. |
| Kilku chętnych · 20 s | Tylko osoby, które zaakceptowały warunki, mogą zmieniać swoją zapłatę. Propozycje są jawne. Można zwiększyć ilość, dodać składnik, zastąpić zapłatę innym pakietem albo pozostawić ją bez zmian. Sprzedawany pakiet jest zablokowany. |
| Wybór sprzedającego · 20 s | Po zakończeniu licytacji sprzedający widzi ostateczne propozycje obok siebie i wybiera jedną, także przy identycznych ofertach. Gra nie przelicza różnych dóbr na wspólną wartość. Przy braku wyboru oferta wygasa. |

W licytacji każdy zaczyna z pierwotną zapłatą. Brak działania zachowuje ostatnią poprawną propozycję. **Zatwierdź zapłatę** zamyka edycję dla danej osoby. Gdy zatwierdzą wszyscy licytujący, wybór zaczyna się wcześniej. Zmiana zapłaty nie przedłuża okna licytacji.

**Przykład.** A wystawia sapera za 5 złota. B i C akceptują, D odmawia. B podnosi zapłatę do 6 złota. C proponuje 5 złota i 2 żywności. A potrzebuje racji, więc wybiera C. C dostaje sapera, A otrzymuje zapłatę, a B odzyskuje dostęp do całej zarezerwowanej kwoty. D nie może dołączyć po zamknięciu zgłoszeń.

### 5.3. Rozliczenie i własność

Serwer sprawdza właścicieli, salda oraz pojemność obu obozów **po całej wymianie**. Wymiana jeden za jednego jest możliwa nawet przy dwóch pełnych obozach. Nieudana edycja zachowuje poprzednią zapłatę i jej rezerwację. Sprzedający nie może podmienić towaru ani cofnąć publikacji po akceptacji.

Serwer wykonuje całą wymianę dokładnie raz albo odrzuca ją w całości. Zwalnia wszystkie blokady przy każdym zamknięciu oferty. Niewolnik przechodzi do nowego obozu z tym samym ID, od razu jest wierny nabywcy i może walczyć przeciw poprzedniemu właścicielowi. Sprzęt wraca do magazynu dotychczasowego właściciela. Historia pokazuje uczestników, rundę i faktycznie przekazane dobra.

### 5.4. Gotowość i bezczynność

- **Gotowy** jest dostępny dla każdego uczestnika handlu niezależnie od kolejki. Gotowość jest zerowana na początku każdej fazy handlu. Gracz gotowy pomija własne wystawianie, może nadal odpowiedzieć na ofertę lub wycofać gotowość. Po powrocie wystawia w swojej najbliższej kolejce.
- Gdy wszyscy są gotowi i stół jest pusty, handel kończy się natychmiast. Przy otwartej ofercie najpierw trzeba ją zamknąć.
- Pierwsze kliknięcie **Gotowy** uruchamia roboczo 90 s bezczynności. Dopóki nikt nie potwierdził gotowości, nie ma odliczania do końca handlu. Wycofanie ostatniej gotowości wyłącza licznik.
- Publikacja zeruje licznik. Podczas zgłoszeń, licytacji i wyboru jest wstrzymany. Po zamknięciu oferty, także bez sprzedaży, zaczyna od pełnej wartości, jeśli ktoś nadal jest gotowy. Gotowość pozostałych pozostaje w mocy.
- Jeśli przez pełne 90 s nikt nie wystawi kolejnej oferty i każdy niegotowy otrzymał możliwość ruchu zgodnie z §13.2, serwer traktuje brakujące potwierdzenia jako gotowość. Licznik nie skraca czasu na odpowiedź ani nie rozstrzyga transakcji. UI pokazuje spokojny komunikat „Handel zakończy się po 90 s bez nowych ofert”.
- Zakończenie handlu prowadzi do przygotowania armii i bitwy w bieżącej rundzie. Następna runda zaczyna się po rozliczeniu strat.

## 6. Interakcje i dostęp do informacji

Zakup odbiera innym dostęp do konkretnego goblina, ale odkrywa przed kolejnym graczem nową możliwość. Odmowa handlu może osłabić rywala kosztem własnego dochodu. Sprzedający może wybrać mniej hojną propozycję, jeśli obawia się uzbroić silniejszego kupca.

Publiczne są kolejka, wybory taktyki, zdrowie watażków, salda całkowite, skład obozów, posiadany sprzęt, poprzednie formacje, ceny, zakupy, opublikowane propozycje, gotowość, wyniki bitew i eliminacje. Prywatne pozostają szkice ofert, dostępne saldo po blokadach, lista priorytetów i bieżące ustawienie wraz z przydziałem sprzętu aż do wspólnego ujawnienia. Serwer nie wysyła przyszłych losowań.

## 7. Jednostki i zawartość MVP

Wszystkie statystyki i ceny poniżej są robocze. ATK oznacza obrażenia podstawowego ataku, HP — maksymalne zdrowie. Rola i zdolność mają być czytelne bez znajomości innych gier.

| Jednostka | HP | ATK | Żywność | Cena / min. | Liczba w talii | Zdolność |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| Goblin wojownik | 6 | 2 | 1 | 3 / 1 | 4 | +1 ATK za każdego innego żywego goblina w swoim rzędzie. |
| Hobgoblin | 6 | 3 | 2 | 4 / 1 | 2 | Pozostałe żywe gobliny w oddziale otrzymują +1 ATK. |
| Troll | 21 | 12 | 3 | 9 / 5 | 2 | Atakuje w co drugim takcie. Po własnym skutecznym ataku leczy 2 HP. |
| Szczur bojowy | 4 | 3 | 1 | 3 / 1 | 3 | Priorytetowo atakuje tylny rząd, także z własnego tyłu. |
| Szaman | 8 | 1 | 2 | 7 / 3 | 2 | W parzystych taktach zamiast ataku leczy najbardziej ranną żywą jednostkę o 3 HP. |
| Goblin saper | 5 | 2 | 1 | 3 / 1 | 2 | Po wyłączeniu z walki zadaje 4 DMG wszystkim żywym wrogom w pierwszym rzędzie. |
| Padlinożerca | 8 | 2 | 1 | 5 / 1 | 2 | +1 ATK za każdą wyłączoną jednostkę po dowolnej stronie w bieżącej bitwie. |
| Wiedźma | 7 | 2 | 2 | 6 / 2 | 2 | Atakuje dystansowo, nakłada klątwę: leczenie celu spada o połowę przez 3 kolejne takty. |
| Ork tarczownik | 13 | 3 | 2 | 6 / 2 | 2 | Bezpośrednie ataki zadają mu o 1 DMG mniej (minimum 1). |
| Goblin łucznik | 6 | 3 | 1 | 5 / 1 | 2 | Atakuje także z tylnego rzędu. |
| Goblin kucharz | 7 | 1 | 1 | 4 / 1 | 2 | Raz na bitwę: na początku czwartego taktu leczy wszystkich żywych goblinów sojuszniczych o 2 HP. |
| Ogr | 24 | 4 | 3 | 8 / 4 | 1 | Atak zadaje dodatkowo 2 DMG sąsiadom celu w jego rzędzie. |
| **Suma ofert** | | | | | **26** | |

Wojownik, hobgoblin, saper, łucznik, kucharz i padlinożerca mają tag „goblin”. Tylko te typy korzystają z premii dla goblinów. Ta sama zasada własności, handlu, wierności i strat dotyczy wszystkich 12 typów. Watażka jest poza talią i oddziałem. Jednostki startowe pochodzą spoza talii. Bonusy kumulują się, o ile opis nie mówi inaczej. Powtórzenie tego samego efektu czasowego odnawia jego czas bez zwiększania siły.

### 7.1. Przykładowe archetypy

| Archetyp | Przykładowe jednostki | Główna decyzja ekonomiczna | Miękka kontra |
| --- | --- | --- | --- |
| Horda | Wojownicy, hobgoblin, kucharz | Szybka rekrutacja tanich jednostek i zapewnienie żywności | Obrażenia obszarowe |
| Ciężka piechota | Trolle, tarczownik, szaman | Mała liczba drogich jednostek i trwałe wyposażenie | Ograniczenie leczenia, ataki na zaplecze |
| Saperzy | Saperzy, padlinożerca | Zakup komplementarnych jednostek, metal na amulet | Presja na padlinożercę |
| Zasadzka | Szczury bojowe, jednostki osłonowe | Niskie koszty żywności, szybkie eliminowanie wsparcia | Liczna armia, osłonięte zaplecze |
| Kupiec | Zmienna armia | Oszczędzanie, przeceny i sprzedaż zasobów | Śmierć tanich obrońców i rabunek oszczędności |

Archetypy można łączyć i zmieniać w trakcie partii.

## 8. Wyposażenie

Przedmiot jest wytwarzany w fazie przygotowań za metal, pozostaje w obozie do eliminacji właściciela lub usunięcia przedmiotu i może być dowolnie przekładany pomiędzy jednostkami przed walką. Jedna jednostka może używać maksymalnie jednego przedmiotu. Wytwarzanie nie jest losowe. Wszystkie receptury są dostępne od początku.

| Przedmiot | Metal | Efekt |
| --- | ---: | --- |
| Żelazny miecz | 2 | +2 ATK |
| Żelazna zbroja | 2 | +5 maksymalnego HP |
| Zatrute ostrze | 3 | Bezpośredni atak nakłada truciznę: 1 DMG przez 3 kolejne takty, bez kumulacji. |
| Amulet śmierci | 3 | +1 ATK za każdego wyłączonego sojusznika w danej bitwie. |
| Kusza | 2 | Pozwala wykonywać zwykły atak z tylnego rzędu. |
| Talizman życia | 3 | Leczy posiadacza o 2 HP w co trzecim takcie. |

Przedmioty nie niszczą się w bitwie. Nie można ich sprzedać ani rozłożyć na metal. Wszelkie bonusy zdobyte podczas bitwy resetują się po jej zakończeniu. W MVP można usunąć przedmiot z magazynu bez zwrotu kosztu, aby zwolnić miejsce.

## 9. Automatyczna walka

### 9.1. Formacja

Armia ma planszę 2 × 3. Pierwszy rząd osłania drugi. Puste pola są dozwolone. Jednostki walczące wręcz mogą atakować tylko z pierwszego rzędu. Łucznik, wiedźma, szczur bojowy i jednostki z kuszą także z tylnego. Szaman i kucharz mogą wykonywać zdolności wsparcia z obu rzędów. Szaman w nieparzystym takcie wykonuje zwykły atak tylko wtedy, gdy jest w pierwszym rzędzie lub ma kuszę.

Domyślnie atak trafia żywą jednostkę w pierwszym rzędzie w tej samej kolumnie. Jeżeli pole jest puste, wybierana jest najbliższa kolumna, przy remisie lewa z perspektywy atakującego. Gdy nie ma celów z przodu, można atakować tylny rząd. Szczur bojowy odwraca priorytet rzędów. Na początku taktu jednostki z tyłu przesuwają się do pustych pól przed sobą, ale jednostki dystansowe i wspierające pozostają na tyłach, jeśli na pierwszej linii jest jeszcze sojusznik. Przy całkowicie pustym przodzie również awansują. Dla MVP kolumny są indeksowane względem wspólnej osi planszy, a reguła remisu nie zależy od indeksu gracza.

### 9.2. Symulacja deterministyczna

Bitwa trwa do 20 taktów (roboczo 1 s animacji na takt). Na początku jednostki mają pełne HP po uwzględnieniu wyposażenia. Efekty i liczniki z poprzednich bitew są usunięte. Nie ma trafień krytycznych, uników ani losowego wyboru celu.

Kolejność rozliczeń każdego taktu:

1. Rozlicz istniejące obrażenia okresowe, następnie wyłączenia z walki i ich efekty. Zakończ bitwę, jeśli nie ma już jednej lub obu armii.
2. Wykonaj dozwolone przesunięcia formacji i wyznacz aktualne aury, modyfikatory oraz cele. Szaman wybiera żywego sojusznika o największej bezwzględnej utracie HP (remis: najpierw niższy indeks pola). Może leczyć siebie.
3. Na podstawie jednego snapshotu stanu wyznacz akcje wszystkich żywych jednostek: ataki, leczenie, efekty sprzętu i zdolności. Troll wykonuje atak w taktach parzystych. Kucharz wykonuje grupowe leczenie w takcie 4 zamiast ataku.
4. Zsumuj obrażenia i leczenie dla każdej jednostki i zastosuj jednocześnie, z ograniczeniem HP do maksimum. Redukcja tarczownika działa tylko na obrażenia podstawowego ataku, nie na truciznę, eksplozje ani obrażenia obszarowe. Klątwa zmniejsza każde leczenie o połowę, zaokrąglając w dół.
5. Wyłączenia rozlicz równocześnie. Zdolności wyzwalane przy wyłączeniu rozliczaj w kolejnych paczkach aż do ich wyczerpania. Każda może zadziałać tylko raz na jednostkę. Przyrosty ATK za wyłączenia działają od następnego taktu.
6. Nałóż nowe efekty okresowe na żywe cele (aktywne od następnego taktu), zaktualizuj ich liczniki i sprawdź warunek zakończenia walki.

Na potrzeby prototypu „skuteczny atak” trolla oznacza wykonanie akcji na poprawny cel. Leczenie nie przywraca do walki jednostek wyłączonych w poprzednich etapach. Silnik nie przetwarza graczy sekwencyjnie w sposób dający jednej stronie pierwszeństwo w ataku.

### 9.3. Wynik i straty

Przy 0 HP jednostka wypada z bieżącego starcia. Od razu uruchamia efekty sapera, padlinożercy i amuletu, jeśli mają zastosowanie. Dopiero po ostatnim efekcie serwer ustala wynik. Wygrywa strona, która jako jedyna ma walczące jednostki. Pusta formacja przegrywa z niepustą. Dwie puste formacje, obustronne wyłączenie wszystkich jednostek lub przetrwanie obu stron po 20 taktach oznaczają remis.

**Propozycja do playtestów.** Przegrany traci na stałe pierwszą jednostkę wyłączoną z jego oddziału. Przy jednoczesnym wyłączeniu kilku decyduje kolejność pól w formacji początkowej, najpierw przód od lewej do prawej, potem tył w tym samym porządku z perspektywy właściciela. Dzięki temu gracz może osłonić drogą jednostkę kosztem taniego obrońcy. Jeśli przegrany wystawił pustą formację, nikt nie ginie w obozie.

| Skutek | Zwycięzca | Przegrany | Remis po obu stronach | Pauza |
| --- | --- | --- | --- | --- |
| Watażka | Bez obrażeń | −3 HP | −1 HP | Bez obrażeń |
| Trwała utrata jednostek | Brak | Najwyżej jedna | Brak | Brak |
| Łup | Otrzymuje zrabowane zasoby | Oddaje 25% każdego zasobu | Brak | Brak |

Serwer zaokrągla łup w dół dla każdego zasobu po opłaceniu armii. Z 9 złota, 3 żywności i 4 metalu przechodzą 2 złota i 1 metal. Dopiero potem obowiązuje limit przechowywania żywności. Łup przechodzi także przy śmiertelnym ciosie w watażkę.

Sprzęt zabitego wraca do magazynu. Pozostali wracają z wyposażeniem i pełnym HP na kolejną rundę. Rezerwa jest bezpieczna. Raport odróżnia wyłączenia od trwałej śmierci, pokazuje źródła obrażeń i leczenia, zmianę zdrowia watażki oraz bilans rabunku. Serwer rozlicza wszystkie areny przed sprawdzeniem zwycięstwa.

## 10. Rywalizacja i zwycięstwo

### 10.1. Losowanie przeciwników

| Aktywni | Rozstrzygnięcie po handlu |
| --- | --- |
| 4 | Serwer losuje z równą szansą jeden z trzech możliwych podziałów na dwie rozłączne pary. |
| 3 | Serwer losuje kolejność pauz na trzy rundy. W każdej jedna osoba pauzuje, pozostałe dwie walczą. Po pełnym cyklu losuje nową kolejność bez dwóch pauz z rzędu. |
| 2 | Pozostali walczą ze sobą w każdej rundzie. |
| 1 | Partia zakończona. |

Zmiana liczby aktywnych unieważnia plan pauz. Pauzujący uczestniczy w gospodarce i handlu, może wytwarzać wyposażenie, nie wystawia oddziału, nie płaci za żywność, nie zdobywa łupu i może obserwować bitwę. Obowiązuje go ten sam limit zapasów po rundzie. Przyszłe pary i pauzy są ukryte.

### 10.2. Eliminacja

**Gracz odpada tylko wtedy, gdy ginie jego watażka.** Watażka dowodzi spoza planszy 2 × 3. Nie zajmuje pola ani miejsca w obozie, nie zużywa żywności, nie podlega wymianie i nie może otrzymać sprzętu. Obrażenia otrzymuje wyłącznie przy rozliczeniu pojedynku według §9.3. Roboczo zdrowie jest trwałe, bez leczenia. Przy 0 HP watażka ginie niezależnie od liczby ocalałych jednostek.

Przykład. Watażka A ma 6 HP i traci ostatniego wojownika w przegranej bitwie. Zostają mu 3 HP, więc w kolejnej rundzie może kupić nowy oddział. Jeśli znów przegra, odpadnie nawet z pełną rezerwą.

- Gdy żyje co najmniej dwóch watażków, serwer rozpoczyna kolejną rundę. Wyeliminowani mogą obserwować stan publiczny. Tracą prawo ruchu, handlu i potwierdzania gotowości. Ich majątek znika po rozliczeniu łupu.
- Wygrywa gracz, którego watażka jako jedyny pozostał przy życiu. Przy trzech graczach może to być pauzujący, jeśli obaj rywale zginą wskutek remisu.
- Gdy ostatni watażkowie giną równocześnie, roboczo przewidziano remis całej partii. Nie ma punktacji ani rozstrzygania na podstawie majątku, obrażeń czy liczby zwycięstw.

## 11. UX/UI i kierunek artystyczny

### 11.1. Ekrany MVP

| Ekran | Wymagania |
| --- | --- |
| Lobby | Kod pokoju, 2–4 miejsca, gotowość, start, ostrzeżenie o motywie niewolnictwa i przemocy. |
| Taktyka | Trzy ilustrowane akcje z pełnym dochodem. Po ostatnim wyborze wspólna animacja wypłaty. |
| Targ | Sześć klatek, cenówki, podgląd zdolności, „Kup” i „Zakończ zakupy”. Po zakupie otwarcie kraty, wymiana więźnia i usunięcie wszystkich oznaczeń zakończenia zakupów. |
| Handel | Jeden stół, koszyki obu stron, etap i czas oferty, zgłoszeni kupcy, porównanie zapłat, historia i osobny przycisk „Gotowy”. |
| Przygotowanie | Przeciwnik, koszt racji, formacja, rezerwa, przeciąganie sprzętu i zatwierdzenie. |
| Arena | Obie armie, paski zdrowia, efekty, numer taktu i dostęp do wyniku drugiego starcia, jeśli się odbyło. |
| Raport | Wyłączeni, zabity, HP watażki przed i po bitwie, kierunek transferu łupu i przyczyny eliminacji. Obserwacja po odpadnięciu. |
| Koniec | Imię ostatniego gracza, historia rund i powrót do lobby. |

Targ, obóz i handel korzystają ze wspólnego ekranu. Górna belka pokazuje numer rundy, fazę, aktywnego gracza, portrety watażków z aktualnym HP i własne zasoby. Z prawej widać kolejność miejsc z oznaczeniem pierwszego gracza. Poza własną turą można oglądać klatki, obozy i historię.

```text
 RUNDA 3    REKRUTACJA    Ruch C → D         Złoto 8   Żywność 3   Metal 1
 ─────────────────────────────────────────────────────────────────────────
 TARG NIEWOLNIKÓW                                      KOLEJNOŚĆ
 [Wojownik] [Saper] [Szaman] [Łucznik] [Kucharz] [Troll]  C  pierwszy · ruch
     3         3       7         5         4       9     D  następny
                                                         A  zakończył zakupy
 Wybrano sapera     [Kup za 3] [Zakończ zakupy]          B  odpadł
 ─────────────────────────────────────────────────────────────────────────
 OBÓZ   Przód [ ][ ][ ]   Tył [ ][ ][ ]   Rezerwa [ ][ ][ ][ ]   Sprzęt
```

### 11.2. Czytelność

- Karta jednostki pokazuje HP, ATK, wyżywienie, cenę i opis zdolności. Przecena ma widoczny wiek oferty.
- Podgląd transakcji pokazuje dokładnie, co każda strona zyska i straci. Akceptacja nie może następować jednym przypadkowym kliknięciem podczas edycji oferty.
- Zasoby dostępne do wydania i zasoby zarezerwowane są rozróżniane we własnym interfejsie.
- Błędy są komunikowane przy konkretnej akcji (brak zasobów, zakończona faza, zajęta oferta), nie przez niejasny ogólny komunikat.
- Informacje o zagrożeniach, statusach i graczach nie mogą być kodowane wyłącznie kolorem. Tooltipy nie zasłaniają przycisków zatwierdzających.
- Nowy gracz otrzymuje krótką instrukcję pierwszej rundy i kontekstowe podpowiedzi. Pełny samouczek interaktywny nie jest wymagany w MVP.

### 11.3. Kierunek artystyczny

**Zatwierdzone wzorce wizualne**

- [Sklep i rekrutacja](docs/art-reference/rekrutacja.png) — układ sześciu klatek, oświetlenie, paleta, wyróżnienie wybranej jednostki i panel zakupu.
- [Postacie, wyposażenie i zasoby](docs/art-reference/jednostki-i-przedmioty.png) — proporcje, mimika, sylwetki, kolory oraz szczegółowość dużych ilustracji i ikon.
- [Walka na arenie](docs/art-reference/walka.png) — uproszczone sylwetki, duże piksele, rozmieszczenie obu formacji 2 × 3 i czytelne paski zdrowia.

Plansze określają styl. Ceny, statystyki i działanie przycisków wynikają z reguł opisanych w PRD.

Punktem odniesienia dla pixel artu jest **Slotbound**. Projekt wykorzystuje własne sylwetki, animacje, ikony i układ interfejsu. Centralną sceną jest boczny widok zatłoczonego targu. Ciepłe światło palenisk wydobywa twarze zza ciemnych krat. Ceny wiszą na jasnych tabliczkach pod klatkami. Zardzewiałe okucia, łańcuchy i zakrwawione deski mają pokazywać brutalność handlarzy wobec goblinów.

**Groteska i czarny humor.** Strażnik z rozmachem zatrzaskuje kratę na własnym palcu. Goblin za jego plecami liczy zęby wyplute po ostatnim ciosie. Po sprzedaży strażnik wypycha niewolnika z klatki. Każdy gatunek nosi znak właściciela, zmieniany także przy odsprzedaży.

**Walka.** Obie formacje 2 × 3 mieszczą się w całości na ekranie. Jednostki mają osobne, bardzo uproszczone sprite’y z dużymi, wyraźnymi pikselami w stylu Slotbound. Roboczo testujemy siatkę 12 × 12 lub 16 × 16 pikseli na postać. Wystarczą charakterystyczny kontur, kilka kolorów i jeden czytelny rekwizyt, np. bomba sapera lub tarcza orka. Rysujemy je od podstaw, zachowując kolory i cechy rozpoznawcze większych ilustracji. Tło pozostaje ciemne i oszczędne.

Na arenie ciosy odrzucają ciała, krew obficie bryzga na deski, a po eksplozji sapera na ziemię spada osmalony hełm. Wyłączony wojownik leży oszołomiony. Dopiero po rozstrzygnięciu starcia widać krwawą animację dobicia ofiary. Ocaleni kuśtykają do obozu. Gdy ginie watażka, jego portret pęka, a sztandar obozu pada. Efekty krwi nie zasłaniają pasków zdrowia ani raportu. Animacje nie blokują kolejnego ruchu.

Robocza rozdzielczość logiczna to 640×360. Sprite’y powiększamy w skali całkowitej metodą nearest-neighbor. Minimalny zestaw obejmuje 12 sylwetek jednostek, portret watażki z wariantami obrażeń, 6 ikon sprzętu, 3 ikony zasobów, targ, arenę, animacje bezczynności, zakupu, ataku, trafienia i śmierci, efekty leczenia, trucizny, klątwy i eksplozji. Dźwięki rygla, monet i uderzeń uzupełniają komunikaty wizualne.

## 12. Wymagania funkcjonalne i kryteria akceptacji

Priorytet P0 oznacza obowiązkowe wymaganie grywalnego MVP, P1 — usprawnienie po zweryfikowaniu rdzenia gry. Testy są warunkami odbioru, a nie potwierdzeniem, że funkcje już działają.

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
| --- | --- | --- | --- |
| FR-01 | P0 | Lobby | Partie startują dla 2, 3 i 4 gotowych osób. Samotny gracz nie wystartuje, piąty nie dołączy. |
| FR-02 | P0 | Kolejka | Ruch poza turą jest odrzucany. Pierwszeństwo przechodzi przez aktywne miejsca, również po eliminacji pierwszego. |
| FR-03 | P0 | Taktyka | Przed ostatnim wyborem nikt nie otrzymuje dochodu. Potem każdy dostaje właściwą sumę dokładnie raz. |
| FR-04 | P0 | Klatki | Wszyscy widzą tych samych sześciu niewolników. Przeceny, wygaśnięcie i uzupełnienie działają także po wyczerpaniu talii. |
| FR-05 | P0 | Zakup | A płaci cenę z klatki raz. B widzi następcę. Ponowienie zakupu starego ID nie kupuje następcy. |
| FR-06 | P0 | Obiegi | C kończy zakupy, D kupuje, A i B kończą zakupy. C znów może kupić. Jeśli kupi, do rozpoczęcia handlu potrzeba kolejnych czterech decyzji „Zakończ zakupy” w kolejności D, A, B, C. |
| FR-07 | P0 | Zgłoszenia | Bez chętnych towar zostaje u sprzedającego. Jeden chętny kupuje po zamknięciu zgłoszeń. Dwóch przechodzi do licytacji. |
| FR-08 | P0 | Licytacja | Przykład z §5.2 kończy się wyborem C. B może pozostawić zapłatę bez zmian. D nie może licytować. Nikt nie zmienia towaru. |
| FR-09 | P0 | Wymiana | Zamiana goblinów przy pełnych obozach działa. Sprzęt zostaje, wierność przechodzi. Błędna zapłata nie usuwa poprzedniej. |
| FR-10 | P0 | Obóz i rezerwa | Nie można przekroczyć 10 niewolników, 6 aktywnych jednostek i 4 miejsc rezerwy. Po zakupie jednostkę można przenieść między dostępnymi polami obozu. |
| FR-11 | P0 | Żywność | Armia z kosztem 7 przy 6 racjach nie może zostać zatwierdzona. Koszt jest pobierany tylko raz, rezerwa nic nie kosztuje. |
| FR-12 | P0 | NPC | Można dokupić dwie racje za 4 złota. Trzecia racja i zakup goblina w przygotowaniu są niedostępne. |
| FR-13 | P0 | Crafting i przedmioty | Produkcja miecza pobiera 2 metalu. Nie można wyposażyć jednego przedmiotu jednocześnie na dwóch jednostkach. |
| FR-14 | P0 | Formacja i blokada | Jednostki można przemieszczać, a po zablokowaniu rundy nie można zmienić ustawienia ani ekwipunku. |
| FR-15 | P0 | Automatyczna walka | Identyczny stan początkowy daje identyczny wynik i log. Jednoczesne wyłączenie obu armii daje remis. |
| FR-16 | P0 | Zdolności jednostek | Każda z 12 jednostek i każdy przedmiot przechodzą testy izolowane oraz podstawowych interakcji. |
| FR-17 | P0 | Eliminacja | Przy 3 HP watażki pusty obóz może kupować. Przy 0 HP nawet pełna rezerwa nie chroni przed eliminacją. Ostatni żywy watażka wygrywa. |
| FR-18 | P0 | Prywatność | Dane klienta nie ujawniają cudzych szkiców, ustawień przed blokadą ani przyszłych losowań. |
| FR-19 | P0 | Ponowne połączenie | Rozłączony gracz może wrócić na swoje miejsce i otrzymać aktualny stan, bez powielenia zasobów lub akcji. |
| FR-20 | P0 | Brak aktywności | Zegar nie zatrzymuje partii, a nieaktywny gracz wykonuje wyłącznie zdefiniowane działania domyślne. |
| FR-21 | P0 | Podstawowy raport bitewny | Gracz może zidentyfikować źródła obrażeń i leczenia oraz sprawdzić wynik wszystkich rozegranych walk. |
| FR-22 | P0 | Podsumowanie | Po końcu gry widać rezultat i historię bez punktacji. Można wrócić do lobby i zacząć nową partię. |
| FR-23 | P1 | Rozbudowane statystyki | Podsumowanie pokazuje dodatkowo zyski z transakcji, wykorzystanie zasobów i historię zakupów. |
| FR-24 | P1 | Obserwacja i replay | Można obejrzeć przebieg zakończonych walk na podstawie zapisanych zdarzeń. |
| FR-25 | P0 | Gotowość | Bez gotowych nie ma odliczania do końca handlu. Pierwsza gotowość uruchamia licznik. Komplet przy pustym stole kończy fazę od razu. |
| FR-26 | P0 | Bezczynność | Oferta w 89. sekundzie wstrzymuje zamknięcie. Po rozliczeniu licznik wraca do 90 s. Brak kolejnej oferty pozwala przejść dalej. |
| FR-27 | P0 | Dobór par | Przy 4 osobach każdy walczy raz na rundę, przy stałej trójce każdy pauzuje raz w cyklu, przy 2 jest jeden pojedynek. |
| FR-28 | P0 | Straty | Po porażce z trzema wyłączonymi ginie tylko pierwszy z nich. Sprzęt zostaje. Przy remisie wszyscy wracają. Rabunek z §9.3 przenosi dokładnie wskazane ilości. Remis nie przenosi zasobów. |
| FR-29 | P0 | Oprawa | Widać uwięzienie, sprzedaż, zmianę znaku właściciela, trafienie i śmierć. Każdy typ rozpoznaje się po sylwetce. Wyłączenie i śmierć mają osobne animacje. |
| FR-30 | P0 | Watażka | Z 12 HP po porażce, remisie i pauzie zostaje kolejno 9, 8 i 8 HP. Ponowienie rozliczenia nie zadaje obrażeń. Watażki nie można sprzedać. |
| FR-31 | P0 | Wyłączenie | Saper wybucha raz nawet przy remisie. Przy dwóch równoczesnych wyłączeniach po stronie przegranej ginie pierwszy według początkowych pól. Rezerwa pozostaje bezpieczna. |
| FR-32 | P0 | Gatunki | Można kupić trolla, wymienić go na orka i wystawić orka do walki. Żaden nie otrzymuje premii hobgoblina. |

Przy zakupie lub wymianie serwer umieszcza jednostkę w wolnym polu obozu (formacja lub rezerwa). Nie wolno przekroczyć fizycznej pojemności żadnego obszaru. Jeśli rezerwa jest pełna, można kupić jednostkę do wolnego pola formacji, a ostateczny wybór aktywnej armii następuje dopiero przed walką. Nieaktywna jednostka może czasowo pozostać na polu formacji, ale nie jest liczona jako uczestnik bitwy.

## 13. Multiplayer i wymagania niefunkcjonalne

Dobór silnika i technologii sieciowej pozostaje otwarty. Poniższe wymagania są niezależne od stosu technologicznego.

### 13.1. Autorytatywny stan gry

- Serwer jest jedynym źródłem prawdy o zasobach, rynku, zegarze, formacjach, transakcjach, walce, stratach i eliminacjach. Klient wysyła intencje, nie wyniki obliczeń.
- Każde żądanie zawiera identyfikator gracza, partii, rundy, fazy, tury, wersji oferty, jeśli dotyczy, i unikalny identyfikator akcji. Powtórzenie zaakceptowanego żądania nie wykonuje go drugi raz.
- Serwer sprawdza poprawność kosztów, właściciela jednostki, uprawnień, dostępności zasobów oraz limitów, także gdy klient próbuje ominąć UI.
- Prywatny stan nie jest rozsyłany do nieuprawnionych klientów. Publiczne snapshoty nie zawierają ukrytych ofert ani klucza pozwalającego przewidzieć kolejność przyszłego rynku.
- Zegar fazy pochodzi z serwera. Opóźniona akcja po zamknięciu fazy nie jest akceptowana. Terminy zgłoszeń, licytacji, wyboru i bezczynności są niezależne.

### 13.2. Rozłączenia i awarie

Gracz wraca z tokenem sesji do aktualnego stanu, po eliminacji jako obserwator. Rozłączenie nie anuluje zobowiązań, nie przedłuża terminów i nie uruchamia bota. Domyślnie po 90 s bez działania w wymaganej turze serwer stosuje poniższe reguły. To zabezpieczenie dotyczy pojedynczego ruchu. Licznik zakończenia handlu z §5.4 działa niezależnie.

| Sytuacja | Działanie zastępcze |
| --- | --- |
| Taktyka | Handel z karawaną. |
| Rekrutacja | Serwer wybiera „Zakończ zakupy” za gracza tylko dla obecnej oferty targu. |
| Wystawianie w handlu | Pominięcie ruchu. Rozłączonego gracza serwer pomija od razu. Kliknięcie gotowości nie zmienia czasu na ruch. Jeśli w momencie upływu licznika niegotowy gracz nie dostał jeszcze swojej kolejki od początku odliczania, najpierw otrzymuje możliwość wystawienia lub pominięcia ruchu. |
| Otwarta oferta | Obowiązują krótsze terminy §5.2. Bez odpowiedzi brak zgłoszenia, po akceptacji ostatnia ważna zapłata, bez wyboru sprzedawcy wygaśnięcie. |
| Przygotowanie | Zachowanie poprawnej formacji. Przy deficycie wycofywanie od końca listy priorytetów. Jeśli zostaje pusta, wystawienie pierwszego dostępnego niewolnika mieszczącego się w budżecie. Bez automatycznych zakupów. |

Jeżeli wszyscy aktywni gracze utracą połączenie, sesja jest utrzymywana przez roboczo 120 sekund, a potem zamykana. Awaria samego procesu serwera może zakończyć niezapisaną partię. Trwałe odzyskiwanie pełnej rozgrywki po awarii infrastruktury nie jest wymaganiem MVP. Gracz otrzymuje jasny komunikat o zakończeniu połączenia.

### 13.3. Wydajność i niezawodność

| Obszar | Roboczy cel do testów |
| --- | --- |
| Klient | Stabilne 60 FPS podczas zwykłej rozgrywki na ustalonej konfiguracji referencyjnej PC. |
| Symulacja | Jeden deterministyczny pojedynek obliczany w czasie poniżej 100 ms na maszynie referencyjnej. |
| Akcje ekonomiczne | p95 czasu od żądania do potwierdzenia poniżej 500 ms w warunkach testowych z RTT do 150 ms. |
| Zegar | Widoczna różnica między zsynchronizowanymi klientami maks. 1 s. |
| Reconnect | Odzyskanie aktualnego stanu po przywróceniu stabilnego połączenia, cel: do 5 s. |
| Integralność | Zero ujemnych sald, powielonych przedmiotów, podwójnie przyznanych niewolników lub łupów w testach. |

Cele wydajnościowe nie są zmierzone. Konfigurację referencyjną należy ustalić po wyborze silnika. MVP nie wymaga publicznego matchmakingu, odporności na ataki infrastrukturalne klasy produkcyjnej ani masowego skalowania. Dane rozgrywki i diagnostyczne powinny używać pseudonimowych identyfikatorów. Zbieranie danych osobowych nie jest potrzebne do walidacji mechanik.

## 14. Model danych — minimum logiczne

| Obiekt | Najważniejsze pola |
| --- | --- |
| Match | ID, faza, runda, prywatny seed, kolejność miejsc, pierwszy gracz, bieżąca tura, cykl pauz, wynik |
| Player | ID, status udziału, ID watażki, aktualne i maksymalne HP watażki, połączenie, taktyka, zasoby, blokady, obóz, sprzęt, priorytety, zakończenie zakupów przy obecnej ofercie targu, gotowość handlowa |
| UnitDefinition | ID typu, tagi, HP, ATK, koszt żywności, ceny, identyfikator zdolności |
| UnitInstance | ID egzemplarza, właściciel, typ, stan (klatka, obóz, poległy, wycofany), położenie, aktywność, ID przedmiotu |
| ItemDefinition / Instance | Typ, koszt, efekt / ID egzemplarza, właściciel, przypisana jednostka |
| Market | Klatki, ID egzemplarzy, rundy pojawienia, ceny, pozostała talia |
| TradePhase | Kolejka, aktywna oferta, stan i termin licznika bezczynności |
| TradeOffer | ID, wersja, sprzedawca, stały towar, żądana zapłata, etap, termin, wybrany kupiec |
| TradeResponse | ID oferty, kupiec, decyzja, aktualna zapłata, rezerwacje, blokada edycji |
| Battle | ID, para, formacje, wersja reguł, zdarzenia, wynik, kolejność wyłączeń, ID trwałej straty, obrażenia watażków, łup, status rozliczenia |
| EventLog | ID zdarzenia, numer sekwencyjny, faza, typ, czas, dane diagnostyczne |

Konfiguracja cen, dochodów, zdolności, puli rynku i czasu faz powinna być oddzielona od kodu UI. Snapshot walki jest niezmienny. Zapis wersji reguł pozwala odróżniać wyniki różnych iteracji balansowania.

## 15. Plan realizacji i granice MVP

| Etap | Zakres | Warunek przejścia |
| --- | --- | --- |
| E0 — prototyp reguł | Tekstowa lub uproszczona symulacja rynku, żywności, handlu i walki, z lokalnymi testami 2–4 osób | Można rozegrać całą partię. Pojawiają się realne dylematy i wymiany. |
| E1 — rdzeń systemu | Deterministyczna walka, konfiguracja jednostek, przedmioty, ekonomia, kolejki, handel, eliminacje | Testy reguł i integralności przechodzą automatycznie. |
| E2 — multiplayer | Lobby, autorytatywny stan, synchronizacja, handel, prywatne dane, reconnect | Grupy 2, 3 i 4 klientów kończą pełne partie bez ręcznej naprawy stanu. |
| E3 — grywalne MVP | Pixel art, animacje, czytelne UI, raporty i podstawowy onboarding | Wszystkie P0 spełnione, możliwe zewnętrzne playtesty. |
| E4 — balans i iteracje | Analiza danych, zmiany parametrów, test alternatyw handlu i strat | Spełnione lub świadomie zrewidowane cele walidacji. |

**Poza zakresem MVP:** matchmaking publiczny, ranking sezonowy, monetyzacja, kampania, progresja konta, klasy i frakcje wybierane przed partią, rozbudowa obozu, drzewka technologii, dodatkowe mapy, FFA na jednej arenie, pożyczki, handel wyposażeniem, aukcje na targu, wbudowany czat tekstowy i głosowy, boty zastępujące graczy.

Najpierw należy zweryfikować gospodarkę z prawdziwymi ludźmi, zanim powstaną finalne animacje, rozbudowana oprawa czy infrastruktura rankingowa. Symulacja z botami może pomóc wykrywać skrajne przypadki balansu, lecz nie zastąpi testowania negocjacji.

## 16. Walidacja produktu i playtesty

### 16.1. Hipotezy

- H1. Gracze dobrowolnie wymieniają zasoby i gobliny również w pojedynku dwóch osób.
- H2. Przecena, natychmiastowe uzupełnianie klatek i rotacja tworzą dylemat między zakupem a czekaniem.
- H3. W partiach na 3–4 osoby sprzedający rozważają różne zapłaty, a kupcy rozumieją, kiedy mogą zmienić propozycję.
- H4. Gracze rozróżniają pominięcie ruchu, zakończenie zakupów i gotowość do zamknięcia handlu.
- H5. Straty są zrozumiałe, a po pierwszej porażce pozostaje realna możliwość odbudowy.
- H6. Gra prowadzi do eliminacji bez przewlekłych remisów i nadmiernego oczekiwania po odpadnięciu.

### 16.2. Robocze wskaźniki sukcesu

| Metryka | Cel początkowy | Pomiar |
| --- | --- | --- |
| Aktywność handlowa | Mediana co najmniej jednej wymiany na osobę w partii | Liczba rozliczonych wymian podzielona przez liczbę graczy na starcie |
| Udział w handlu | Co najmniej 75% graczy wykonuje minimum jedną wymianę | Udział graczy w pełnych partiach |
| Czas partii | Mediana 20–25 min, bez długich przestojów | Od rozpoczęcia rundy 1 do końca partii |
| Ukończenie partii | Co najmniej 90% rozpoczętych sesji testowych kończy się prawidłowo | Match start / match end |
| Czytelność wyniku | Co najmniej 75% testerów potrafi wskazać konkretną przyczynę jednej porażki | Pytanie po partii, porównanie z logiem |
| Chęć rewanżu | Co najmniej 60% testerów deklaruje chęć kolejnej partii | Ankieta po grze |
| Dominacja strategii | Brak jednego archetypu wygrywającego ponad 45% partii w większej próbie porównawczej | Kodowanie buildów i wyników, z uwzględnieniem umiejętności |

Progi są hipotezami, nie normami branżowymi. Przy 10–20 partiach metryki służą wyłącznie diagnostyce. Nie należy na ich podstawie wyciągać mocnych wniosków statystycznych. Archetypy hybrydowe wymagają spójnych zasad klasyfikacji przed pomiarem dominacji.

### 16.3. Scenariusze testów

| Scenariusz | Co sprawdzamy |
| --- | --- |
| Dwie osoby długo odmawiają wymiany | Czy da się zakończyć handel i rozegrać partię bez partnera handlowego. |
| Trzy osoby przez pełny cykl pauz | Czy pauza daje nadmierną przewagę dzięki brakowi strat. |
| Cztery osoby przechodzą do trzech, a potem dwóch | Czy kolejka, gotowość i parowanie pomijają wyeliminowanych. |
| Wszyscy czekają na przeceny albo kupują najtańszych | Czy ceny i uzupełnienia pozwalają utrzymać różne strategie. |
| Kolejne oferty tuż przed końcem bezczynności | Czy nikt nie traci prawa do licytacji i wyboru. |
| Gracz sprzedaje sapera, potem walczy przeciw niemu | Czy zmiana własności i pozostawienie sprzętu są oczywiste. |
| Eksplozja wyłącza obie armie | Czy każdy watażka traci 1 HP, oddziały wracają, a eliminacje rozliczają się jednocześnie. |
| Gracze wystawiają po jednym goblinie i stale odbudowują zapasy | Czy partia zmierza do końca mimo zachowawczej gry. |
| Rozłączenie przy wyborze lub ponowienie transakcji | Czy serwer zwalnia blokady i nie powiela zapłaty. |

### 16.4. Telemetria prototypu

Rejestrować początek i koniec partii, zmiany faz i tur, wybory taktyki, wypłaty, zakupy, uzupełnienia klatek, pasy, publikacje, akceptacje, zmiany zapłaty, rozliczenia, gotowość, reset i wygaśnięcie licznika, produkcję sprzętu, blokady armii, pary, pauzy, wyłączenia, trwałe straty, HP watażków przed i po walce, łupy, eliminacje i ponowne połączenia.

Osobno dla każdej liczby graczy mierzyć czas oczekiwania na ruch, czas od pierwszej eliminacji do końca, liczbę rund, remisy, udział wymian z goblinami oraz liczbę ofert z kilkoma kupcami. W wywiadzie zapytać o powód odrzucenia wymiany i o to, czy licznik wywoływał presję.

## 17. Ryzyka i otwarte decyzje

| Ryzyko | Co zbadać w prototypie |
| --- | --- |
| Utrata wartościowych jednostek po porażce | Porównać dwie wersje przy tych samych obrażeniach watażki i rabunku. W jednej ginie pierwszy wyłączony, w drugiej wraca cała armia. Zmierzyć zakupy po porażce i szanse powrotu do gry. |
| Zbyt wczesne odpadnięcie i kumulacja łupu | Porównać czas do pierwszej eliminacji dla różnych stawek rabunku i liczby jednostek startowych. |
| Przewaga pierwszego gracza | Porównać zakupy i zwycięstwa według pozycji startowej. |
| Zmowy i celowe wspieranie rywala | Przejrzeć jednostronne wymiany przed eliminacją. |
| Przestoje w kolejce lub wielokrotne wystawianie tej samej oferty | Zmierzyć puste obiegi, powtarzane oferty i czas bez decyzji. |
| Nieczytelne animacje przemocy | Sprawdzić, czy gracze odróżniają trafienie, trwałą śmierć i opuszczenie klatki po sprzedaży. |

Po prototypie pozostają do wyboru silnik, hosting, platforma dystrybucji i konfiguracja referencyjna PC. Do walidacji pozostają też jawność sald, komunikacja bez czatu, tempo przecen oraz długość okien ofert.

## 18. Definition of Done dla MVP

- Grupy 2, 3 i 4 osób mogą przejść od prywatnego lobby do zakończenia partii. Test obejmuje zmianę liczby aktywnych graczy.
- Wszystkie wymagania P0 mają przechodzące testy akceptacyjne.
- Testy transakcji równoczesnych, duplikacji żądań, prywatności danych, timeoutów i ponownego połączenia nie wykazują błędów blokujących ani naruszeń integralności.
- Wszystkie 12 typów jednostek i 6 typów wyposażenia działają zgodnie z wersjonowaną konfiguracją.
- Nowy gracz może bez pomocy twórcy kupić jednostkę, przeprowadzić wymianę, przygotować armię i zrozumieć podstawowy wynik bitwy.
- Przeprowadzono co najmniej 10 pełnych partii z ludźmi w minimum trzech różnych grupach. Zebrano dane i uwagi, udokumentowano problemy krytyczne oraz decyzje dotyczące dalszego balansu.
- Zidentyfikowano, czy główna hipoteza produktu — ekonomia napędzana relacjami pomiędzy konkurentami — jest wspierana przez obserwowane zachowania. Jeżeli nie, priorytetem jest przebudowa mechaniki, a nie dodawanie treści.

## 19. Rejestr decyzji wersji 0.3

**Wymagania** obejmują 2–4 graczy, turę każdego gracza z rotacją pierwszeństwa co rundę, wspólną wypłatę po wyborze taktyk, targ goblińskich niewolników w klatkach, bezwarunkową wierność właścicielowi, zakupy po cenie z klatki i natychmiastowe uzupełnianie. Handel obejmuje gobliny i zasoby. Licytują wyłącznie chętni kupcy, zmienia się wyłącznie zapłata, a sprzedający wybiera propozycję. Gotowość uruchamia zabezpieczenie przed bezczynnością. W grze są losowane starcia, realne straty, eliminacje i zwycięstwo ostatniego gracza bez punktacji. Oprawa to brutalny pixel art inspirowany Slotbound.

**Potwierdzone w wersji 0.3.** Gracz odpada wraz ze śmiercią watażki. Przy trzech osobach losowana jest para, każdy pauzuje raz w trzyrundowym cyklu. Zwycięzca rabuje część zapasów. Na sprzedaż trafiają też niewolnicy innych gatunków. Grotesce i czarnemu humorowi towarzyszą brutalne, krwawe animacje.

**Propozycje do testów.** Watażka poza formacją ma 12 HP bez leczenia, traci 3 HP za porażkę i 1 HP za remis. Jednoczesna śmierć ostatnich watażków daje remis. Przegrany oddaje 25% każdego zasobu i traci pierwszą wyłączoną jednostkę, jeśli taka była. Wariant porównawczy zachowuje cały oddział. Robocze pozostają również obowiązek wystawienia dostępnej jednostki, losowanie po handlu, automatyczna sprzedaż jedynemu chętnemu, jedna wspólna faza zmian zapłaty, 20 s na każdy etap oferty i 90 s bezczynności.
