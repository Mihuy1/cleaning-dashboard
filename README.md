# Siivousvuorojen työnjohdon minidemo

Selaimessa toimiva demo kotisiivousyrityksen työnjohtajalle. Sen avulla poissaolon aiheuttamat vuoromuutokset hoituvat nopeammin ja pienemmällä virheiden riskillä.

- **Demo:** https://mihuy1.github.io/cleaning-dashboard/ (kirjautumista ei tarvita)
- **Lähdekoodi:** https://github.com/Mihuy1/cleaning-dashboard

## Ratkaistava ongelma

Kun siivooja sairastuu aamulla, työnjohtajan täytyy käydä hänen päivän vuoronsa läpi yksi kerrallaan ja löytää jokaiselle korvaaja. Jokaisen korvaajan kohdalla pitää tarkistaa ainakin seuraavat asiat:

- Onko siivoojalla jo päällekkäinen vuoro?
- Ehtiikö hän ajaa edellisestä kohteesta uuteen ja sieltä seuraavaan?
- Meneekö hän päivän tai viikon tuntirajan yli? Ylityö vaatii siivoojan suostumuksen.
- Onko hän käynyt asiakkaalla aiemmin? Tuttu siivooja on asiakkaalle yleensä parempi.
- Jos korvaaja vie yhden vuoron, vaikeutuuko jonkin toisen avoimen vuoron täyttäminen?

Paperilla tai taulukossa tämä on hidasta ja virhealtista. Demo ei tee päätöksiä työnjohtajan puolesta. Se laskee nämä tarkistukset valmiiksi, näyttää vaihtoehdot järjestyksessä ja varoittaa ongelmista ennen kuin muutos tehdään.

## Päätyönkulku

1. **Aikajana** näyttää jokaisen siivoojan päivän vuorot, kotialueen sekä päivän ja viikon tunnit suhteessa tuntirajoihin.
2. Työnjohtaja merkitsee siivoojan **poissaolevaksi**. Hänen päivän vuoronsa siirtyvät **avoimiin vuoroihin**.
3. Avoimen vuoron **Määritä**-painike avaa paneelin, jossa vapaat siivoojat näkyvät järjestyksessä:
   1. ensin ne, joille vuoro ei aiheuta ylityötä
   2. sitten eniten aiempia käyntejä asiakkaalla
   3. sitten lyhin ajomatka
   4. lopuksi vähiten tunteja tänään.
4. Kun siivooja valitaan, vuoro siirtyy hänen aikajanalleen ja tuntimittarit päivittyvät heti.

## Poikkeustilanteet

- **Ylityö:** Siivooja, jolle vuoro aiheuttaisi päivä- tai viikkoylityötä, näkyy listan lopussa ylityömerkinnällä. Valinta vaatii erillisen vahvistuksen, joka muistuttaa siivoojan suostumuksesta.
- **Ei vapaata siivoojaa:** Jos kukaan ei ehdi vuoroon, paneeli kertoo sen ja ehdottaa vuoron perumista.
- **Ei-vapaat siivoojat ja syyt:** Paneelissa näkyy erikseen, miksi muut eivät käy: poissa, päällekkäinen vuoro tai liian lyhyt siirtymäaika.
- **Vaikutus muihin vuoroihin:** Jokaisen ehdokkaan kohdalla näkyy, vaikeuttaako valinta muiden avoimien vuorojen täyttämistä. Valinta voi esimerkiksi viedä jonkin vuoron ainoan vapaan siivoojan tai ainoan tutun siivoojan. Varoitukset on luokiteltu vakavuuden mukaan.
- **Muut muutokset:** Vuoron voi perua tai palauttaa avoimeksi, ja poissaolevan voi merkitä taas aktiiviseksi. Työnjohtaja voi myös luoda uuden vuoron olemassa olevalle asiakkaalle. Kaikki muutokset vahvistetaan dialogissa ennen kuin ne tehdään.

## Kokeile näin

Tämä on nopein tapa nähdä kaikki tapaukset. Demon yläreunassa on sama vinkki.

1. Merkitse **Aino Korhonen** poissaolevaksi.
2. Avaa avoimet vuorot yksi kerrallaan. Esimerkkidata on rakennettu niin, että mukana on:
   - vuoro, jossa tuttu siivooja ohittaa lähempänä olevan
   - vuoro, jossa ainoa vaihtoehto aiheuttaa ylityötä
   - vuoro, johon ei löydy ketään
   - uuden asiakkaan vuoro, jossa aiempia käyntejä ei ole.
3. **Palauta demo** -painike palauttaa alkutilanteen.

Käyttöliittymän kieli on suomi tai englanti, ja teemana voi valita vaalean, tumman tai järjestelmän teeman. Valinnat löytyvät yläpalkista.

## Tärkeimmät valinnat

- **Pelkkä selainsovellus ilman taustapalvelinta.** Kaikki tila tallentuu selaimen `localStorage`en, joten demo ei tarvitse tietokantaa, kirjautumista tai yhteyksiä muihin järjestelmiin. Tallennettu data on versioitu ja tarkistetaan luettaessa. Jos data on rikki tai vanhaa muotoa, demo palaa alkutilaan.
- **Liiketoimintalogiikka erillään käyttöliittymästä.** Saatavuus, ylityö, järjestys ja vaikutusanalyysi ovat puhtaita TypeScript-funktioita hakemistossa `src/data/`. Niitä voi testata ilman Reactia.
- **Työnjohtaja päättää.** Sovellus ei koskaan siirrä vuoroja automaattisesti. Ylityö on sallittu, mutta se merkitään selvästi ja vaatii vahvistuksen.
- **Yksi päivä.** Rajaus pitää demon yksinkertaisena. Viikkotunnit huomioidaan aiemmin tehtyjen tuntien kautta.
- **Kuvitteellinen data.** 5 siivoojaa (kokoaikaiset 8 h / 40 h ja osa-aikaiset 5 h / 20 h), 8 asiakasta ja 10 vuoroa neljällä pääkaupunkiseudun alueella. Ajoajat alueiden välillä ovat kiinteä taulukko.
- **Teknologiat:** React 19, TypeScript, Vite, Tailwind CSS v4 ja lucide-ikonit.

Tarkempi määrittely on tiedostossa [`docs/PRD.md`](docs/PRD.md). Käsitteet on määritelty tiedostossa [`GLOSSARY.md`](GLOSSARY.md).

## Testaus

- **Automaattiset testit:** Vitest ja Testing Library, 13 testitiedostoa ja 158 testiä.
  - **Logiikka:** saatavuus, siirtymäajat, ylityön laskenta, järjestys, vaikutusanalyysi, tilasiirtymät, tallennuksen validointi ja esimerkkidatan skenaariot.
  - **Käyttöliittymä:** koko työnkulku käyttäjän näkökulmasta (poissaolo → avoin vuoro → määritys), ylityövahvistus, peruminen, uuden vuoron luonti, demon palautus, kielen- ja teemanvaihto.
  - **Käännökset:** suomen- ja englanninkielisillä sanakirjoilla on samat avaimet.
- **Staattiset tarkistukset:** TypeScriptin tyyppitarkistus (`tsc`) ja ESLint.
- **Manuaalinen testaus:** työnkulut on käyty läpi selaimessa molemmilla kielillä sekä vaalealla ja tummalla teemalla.

## Käynnistys

Vaatii Node.js:n (20.19+ tai 22.12+) ja npm:n.

```bash
npm install
npm run dev        # kehityspalvelin osoitteessa http://localhost:5173
npm test           # testit
npm run lint       # ESLint
npm run build      # tyyppitarkistus ja tuotantoversio hakemistoon dist/
npm run preview    # tuotantoversion esikatselu
```

## Keskeneräistä ja rajauksia

- Vain yksi päivä. Viikkonäkymä olisi seuraava luonteva laajennus.
- Ei taustapalvelinta, käyttäjiä tai oikeuksia. Data on vain käyttäjän omassa selaimessa.
- Ei siivoojan omaa näkymää eikä ilmoituksia (tekstiviesti tai sähköposti) siivoojille tai asiakkaille.
- Ajoajat ovat kiinteä aluetaulukko, eivät todellisia reittiaikoja.
- Poissaolevaksi merkitty ja taas aktivoitu siivooja ei saa vanhoja vuorojaan automaattisesti takaisin. Tämä on tietoinen valinta, ja työnjohtaja määrittää vuorot uudelleen itse.
- Uuden vuoron voi luoda vain olemassa olevalle asiakkaalle.
- Näkymä on suunniteltu ensisijaisesti työpöydälle. Kapealla näytöllä aikajana vierii vaakasuunnassa.
