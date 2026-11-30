//servis služi kao centralno mjesto preko kojeg će aplikacija komunicirati sa svime vezano uz termine (klijenta) // Servis je zadužen za pristup podacima termina (klijenta) u SQLite bazi -- komponente pozivaju metode u ovom servisu umjesto pisanja SQL upita


// Uvoz databaseService objekta radi pristupa već otvorenoj SQLite bazi
import databaseService from './database.service'

// Kreiranje klase koja sadrži sve operacije vezane uz termine
class AppointmentService {

  // FUNKCIJA ZA DOHVAT OTVORENE SQLITE BAZE
  getDatabase() {
    return databaseService.db // Vraća referencu na već otvorenu bazu
  } // getDatabase zagrada

  // FUNKCIJA ZA DOHVAT TERMINA TRENERA ZA ODABRANI MJESEC
  async getAppointmentsForMonth(trainerId, year, month) {

    const db = this.getDatabase() // Dohvat otvorene SQLite baze

    // Provjera je li baza otvorena
    if (!db) {
      throw new Error('SQLite baza nije otvorena.')
    } // if zagrada

    // Provjera postoje li svi potrebni podaci za dohvat termina
    if (!trainerId || !year || !month) {
      throw new Error('Podaci za dohvat termina nisu potpuni.')
    } // if zagrada

    // Pretvaranje godine i mjeseca u format YYYY-MM koji se koristi u SQLite upitu
    const odabraniMjesec = `${year}-${String(month).padStart(2, '0')}`

    // Dohvat termina prijavljenog trenera i imena klijenata povezanih s terminima
    const rezultat = await db.query(
      `
      SELECT
        Termini.ID_termina,
        Termini.ID_trenera,
        Termini.Datum_termina,
        Termini.Vrijeme_termina,
        GROUP_CONCAT(
          Klijenti.ID_klijenta || ':' ||
          Klijenti.Ime_klijenta || ' ' ||
          Klijenti.Prezime_klijenta,
          '|'
        ) AS Klijenti

      FROM Termini

      LEFT JOIN Termini_klijenta
        ON Termini_klijenta.ID_termina = Termini.ID_termina

      LEFT JOIN Klijenti
        ON Klijenti.ID_klijenta = Termini_klijenta.ID_klijenta
        AND Klijenti.ID_trenera = Termini.ID_trenera

      WHERE
        Termini.ID_trenera = ?
        AND strftime('%Y-%m', Termini.Datum_termina) = ?

      GROUP BY
        Termini.ID_termina,
        Termini.ID_trenera,
        Termini.Datum_termina,
        Termini.Vrijeme_termina

      ORDER BY
        Termini.Datum_termina ASC,
        Termini.Vrijeme_termina ASC;
      `,
      [trainerId, odabraniMjesec]
    ) // rezultat zagrada

    // Pretvaranje SQL rezultata u JavaScript objekte koje koristi Vue komponenta
    return (rezultat.values || []).map(termin => {

      // Razdvajanje povezanih klijenata u zasebne objekte
      const klijenti = termin.Klijenti
        ? termin.Klijenti.split('|').map(zapis => {

            // Razdvajanje ID-a klijenta od njegovog imena i prezimena
            const [id, name] = zapis.split(':')

            return {
              id: Number(id),
              name
            } // return klijent zagrada

          }) // map klijenti zagrada
        : [] // Ako termin nema klijenata vraća se prazan popis

      return {
        id: termin.ID_termina,
        trainerId: termin.ID_trenera,
        date: termin.Datum_termina,
        time: termin.Vrijeme_termina,
        clients: klijenti
      } // return termin zagrada

    }) // map termini zagrada

  } // getAppointmentsForMonth zagrada


  // FUNKCIJA ZA DOHVAT KLIJENATA PRIJAVLJENOG TRENERA
  async getClientsForTrainer(trainerId) {
    const db = this.getDatabase() // Dohvat otvorene SQLite baze

    if (!db) {
      throw new Error('SQLite baza nije otvorena.')
    } // if zagrada

    if (!trainerId) {
      throw new Error('ID prijavljenog trenera nije dostupan.')
    } // if zagrada

    // Dohvat klijenata koji pripadaju prijavljenom treneru
    const rezultat = await db.query(
      `
      SELECT
        ID_klijenta,
        Ime_klijenta,
        Prezime_klijenta
      FROM Klijenti
      WHERE ID_trenera = ?
      ORDER BY Ime_klijenta ASC, Prezime_klijenta ASC;
      `,
      [trainerId]
    ) // rezultat zagrada

    // Pretvaranje rezultata baze u objekte koje koristi Vue komponenta
    return (rezultat.values || []).map(klijent => ({
      id: klijent.ID_klijenta,
      firstName: klijent.Ime_klijenta,
      lastName: klijent.Prezime_klijenta,
      name: `${klijent.Ime_klijenta} ${klijent.Prezime_klijenta}`
    })) // map zagrada
  } // getClientsForTrainer zagrada


  // FUNKCIJA ZA SPREMANJE NOVOG TERMINA I POVEZIVANJE ODABRANIH KLIJENATA
  async createAppointment({ trainerId, date, time, clientIds }) {

    const db = this.getDatabase() // Dohvat otvorene SQLite baze
    if (!db) { throw new Error('SQLite baza nije otvorena.')  } // if zagrada

    // Provjera obveznog ID-a trenera
    if (!trainerId) {
      throw new Error('ID prijavljenog trenera nije dostupan.')
    } // if zagrada

    // Uklanjanje suvišnih razmaka iz datuma
    const appointmentDate = String(date ?? '').trim()

    // Provjera obveznog datuma i formata YYYY-MM-DD
    if (!appointmentDate) {
      throw new Error('Datum termina je obavezan.')
    } // if zagrada

    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      throw new Error('Datum termina mora biti u formatu godina-mjesec-dan (GGGG-MM-DD)')
    } // if zagrada

    // Razdvajanje datuma na godinu, mjesec i dan
    const [year, month, day] = appointmentDate.split('-').map(Number)

    // Stvaranje UTC datuma radi provjere postoji li datum u kalendaru
    const parsedDate = new Date(Date.UTC(year, month - 1, day))

    // Provjera odgovaraju li dijelovi datuma stvarnom kalendarskom datumu
    const isRealDate =
      parsedDate.getUTCFullYear() === year &&
      parsedDate.getUTCMonth() === month - 1 &&
      parsedDate.getUTCDate() === day

    if (!isRealDate) {
      throw new Error('Datum termina ne postoji u kalendaru.')
    } // if zagrada

    // Uklanjanje suvišnih razmaka iz vremena
    const appointmentTime = String(time ?? '').trim()

    // Provjera obveznog vremena i formata HH:MM
    if (!appointmentTime) {
      throw new Error('Vrijeme početka termina je obavezno.')
    } // if zagrada

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime)) {
      throw new Error('Vrijeme termina mora biti u formatu sat-minuta (HH:MM)')
    } // if zagrada

    // Provjera i priprema ID-eva odabranih klijenata
    const selectedClientIds = [...new Set(
      (clientIds || []).map(Number).filter(id => Number.isInteger(id) && id > 0)
    )]

    // Provjera je li odabran barem jedan klijent
    if (selectedClientIds.length === 0) {
    throw new Error('Odaberite barem jednog klijenta')
    } // if zagrada

    try {
      // Pokretanje transakcije radi zajedničkog spremanja termina i klijenata
      await db.beginTransaction()

      // Provjera postoji li već termin istog trenera na isti datum i vrijeme
      const postojeciTermin = await db.query(
        `
        SELECT ID_termina
        FROM Termini
        WHERE
          ID_trenera = ?
          AND Datum_termina = ?
          AND Vrijeme_termina = ?
        LIMIT 1;
        `,
        [trainerId, appointmentDate, appointmentTime]
      ) // postojeciTermin zagrada

      let appointmentId // ID termina koji će se povezati s klijentima

      if (postojeciTermin.values?.length > 0) {
        // Korištenje postojećeg termina za isti vremenski blok
        appointmentId = postojeciTermin.values[0].ID_termina
      } else {
        // Stvaranje novog termina ako isti vremenski blok još ne postoji
        const rezultat = await db.run(
          `
          INSERT INTO Termini (
            ID_trenera,
            Datum_termina,
            Vrijeme_termina
          )
          VALUES (?, ?, ?);
          `,
          [trainerId, appointmentDate, appointmentTime],
          false
        ) // rezultat zagrada

        // Dohvat ID-a upravo kreiranog termina
        appointmentId = rezultat.changes.lastId
      } // if zagrada

      // Povezivanje svakog odabranog klijenta s terminom
      for (const clientId of selectedClientIds) {
        // Provjera pripada li klijent prijavljenom treneru
        const provjeraKlijenta = await db.query(
          `
          SELECT ID_klijenta
          FROM Klijenti
          WHERE ID_klijenta = ? AND ID_trenera = ?;
          `,
          [clientId, trainerId]
        ) // provjeraKlijenta zagrada

        if (provjeraKlijenta.values?.length === 0) {
          throw new Error('Odabrani klijent ne pripada prijavljenom treneru.')
        } // if zagrada

        // Dodavanje poveznice bez stvaranja duplikata
        await db.run(
          `
          INSERT OR IGNORE INTO Termini_klijenta (
            ID_termina,
            ID_klijenta
          )
          VALUES (?, ?);
          `,
          [appointmentId, clientId],
          false
        ) // db.run zagrada
      } // for zagrada

      // Potvrda svih promjena u bazi
      await db.commitTransaction()

      return appointmentId // Vraćanje ID-a spremljenog termina

    } catch (error) {
      // Poništavanje svih promjena ako spremanje nije uspjelo
      await db.rollbackTransaction()

      throw error // Prosljeđivanje greške komponenti
    } // try-catch zagrada
  } // createAppointment zagrada

   // FUNKCIJA ZA DOHVAT JEDNOG TERMINA ZA EKRAN DETALJA TERMINA
  async getAppointmentById(appointmentId, trainerId) {
    const db = this.getDatabase() // Dohvat otvorene SQLite baze

    if (!db) {
      throw new Error('SQLite baza nije otvorena.')
    } // if zagrada

    if (!appointmentId || !trainerId) {
      throw new Error('Podaci za dohvat termina nisu potpuni.')
    } // if zagrada

    // Dohvat termina koji pripada prijavljenom treneru
    const rezultatTermina = await db.query(
      `
      SELECT
        ID_termina,
        ID_trenera,
        Datum_termina,
        Vrijeme_termina
      FROM Termini
      WHERE ID_termina = ? AND ID_trenera = ?
      LIMIT 1;
      `,
      [appointmentId, trainerId]
    ) // rezultatTermina zagrada

    const termin = rezultatTermina.values?.[0] // Dohvat pronađenog termina

    if (!termin) {
      return null // Termin ne postoji ili ne pripada prijavljenom treneru
    } // if zagrada

    // Dohvat imena i prezimena klijenata povezanih s terminom
    const rezultatKlijenata = await db.query(
      `
      SELECT
        Klijenti.ID_klijenta,
        Klijenti.Ime_klijenta,
        Klijenti.Prezime_klijenta
      FROM Termini_klijenta
      INNER JOIN Klijenti
        ON Klijenti.ID_klijenta = Termini_klijenta.ID_klijenta
      WHERE
        Termini_klijenta.ID_termina = ?
        AND Klijenti.ID_trenera = ?
      ORDER BY
        Klijenti.Ime_klijenta ASC,
        Klijenti.Prezime_klijenta ASC;
      `,
      [appointmentId, trainerId]
    ) // rezultatKlijenata zagrada

    // Vraćanje podataka u obliku koji koristi Vue komponenta
    return {
      id: termin.ID_termina,
      trainerId: termin.ID_trenera,
      date: termin.Datum_termina,
      time: termin.Vrijeme_termina,
      clients: (rezultatKlijenata.values || []).map(klijent => ({
        id: klijent.ID_klijenta,
        firstName: klijent.Ime_klijenta,
        lastName: klijent.Prezime_klijenta,
        name: `${klijent.Ime_klijenta} ${klijent.Prezime_klijenta}`
      }))
    } // return zagrada
  } // getAppointmentById zagrada

  // FUNKCIJA ZA UREĐIVANJE TERMINA I POVEZANIH KLIJENATA
  async updateAppointment({ appointmentId, trainerId, date, time, clientIds }) {
    const db = this.getDatabase() // Dohvat otvorene SQLite baze

    if (!db) {
      throw new Error('SQLite baza nije otvorena.')
    } // if zagrada

    if (!appointmentId || !trainerId) {
      throw new Error('Podaci za uređivanje termina nisu potpuni.')
    } // if zagrada

    // Provjera formata i stvarnog datuma
    const appointmentDate = String(date ?? '').trim()

    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      throw new Error('Datum termina mora biti u formatu GGGG-MM-DD.')
    } // if zagrada

    const [year, month, day] = appointmentDate.split('-').map(Number)
    const parsedDate = new Date(Date.UTC(year, month - 1, day))

    const isRealDate =
      parsedDate.getUTCFullYear() === year &&
      parsedDate.getUTCMonth() === month - 1 &&
      parsedDate.getUTCDate() === day

    if (!isRealDate) {
      throw new Error('Datum termina ne postoji u kalendaru.')
    } // if zagrada

    // Provjera vremena početka termina
    const appointmentTime = String(time ?? '').trim()

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime)) {
      throw new Error('Vrijeme termina mora biti u formatu HH:MM.')
    } // if zagrada

    // Priprema jedinstvenih ID-eva odabranih klijenata
    const selectedClientIds = [...new Set(
      (clientIds || []).map(Number).filter(id => Number.isInteger(id) && id > 0)
    )]

    if (selectedClientIds.length === 0) {
      throw new Error('Odaberite barem jednog klijenta.')
    } // if zagrada

    try {
      // Pokretanje transakcije za uređivanje termina i klijenata
      await db.beginTransaction()

      // Provjera postoji li termin i pripada li prijavljenom treneru
      const postojeciTermin = await db.query(
        `
        SELECT ID_termina
        FROM Termini
        WHERE ID_termina = ? AND ID_trenera = ?
        LIMIT 1;
        `,
        [appointmentId, trainerId]
      ) // postojeciTermin zagrada

      if (!postojeciTermin.values?.length) {
        throw new Error('Termin nije pronađen.')
      } // if zagrada

      // Provjera postoji li drugi termin trenera u novom vremenskom bloku
      const dupliTermin = await db.query(
        `
        SELECT ID_termina
        FROM Termini
        WHERE
          ID_trenera = ?
          AND Datum_termina = ?
          AND Vrijeme_termina = ?
          AND ID_termina != ?
        LIMIT 1;
        `,
        [trainerId, appointmentDate, appointmentTime, appointmentId]
      ) // dupliTermin zagrada

      if (dupliTermin.values?.length) {
        throw new Error('Već postoji drugi termin u odabranom datumu i vremenu.')
      } // if zagrada

      // Provjera pripada li svaki odabrani klijent prijavljenom treneru
      for (const clientId of selectedClientIds) {
        const provjeraKlijenta = await db.query(
          `
          SELECT ID_klijenta
          FROM Klijenti
          WHERE ID_klijenta = ? AND ID_trenera = ?;
          `,
          [clientId, trainerId]
        ) // provjeraKlijenta zagrada

        if (!provjeraKlijenta.values?.length) {
          throw new Error('Odabrani klijent ne pripada prijavljenom treneru.')
        } // if zagrada
      } // for zagrada

      // Ažuriranje datuma i vremena termina
      await db.run(
        `
        UPDATE Termini
        SET Datum_termina = ?, Vrijeme_termina = ?
        WHERE ID_termina = ? AND ID_trenera = ?;
        `,
        [appointmentDate, appointmentTime, appointmentId, trainerId],
        false
      ) // db.run zagrada

      // Uklanjanje prethodnih veza s klijentima
      await db.run(
        `
        DELETE FROM Termini_klijenta
        WHERE ID_termina = ?;
        `,
        [appointmentId],
        false
      ) // db.run zagrada

      // Spremanje novih veza s odabranim klijentima
      for (const clientId of selectedClientIds) {
        await db.run(
          `
          INSERT INTO Termini_klijenta (
            ID_termina,
            ID_klijenta
          )
          VALUES (?, ?);
          `,
          [appointmentId, clientId],
          false
        ) // db.run zagrada
      } // for zagrada

      await db.commitTransaction() // Potvrda svih promjena

      return appointmentId // Vraćanje ID-a uređenog termina

    } catch (error) {
      await db.rollbackTransaction() // Poništavanje promjena ako uređivanje nije uspjelo

      throw error // Prosljeđivanje greške komponenti
    } // try-catch zagrada
  } // updateAppointment zagrada

  // FUNKCIJA ZA BRISANJE TERMINA PRIJAVLJENOG TRENERA
  async deleteAppointment(appointmentId, trainerId) {
    const db = this.getDatabase() // Dohvat otvorene SQLite baze

    if (!db) {
      throw new Error('SQLite baza nije otvorena.')
    } // if zagrada

    if (!appointmentId || !trainerId) {
      throw new Error('Podaci za brisanje termina nisu potpuni.')
    } // if zagrada

    try {
      // Pokretanje transakcije za brisanje termina i povezanih klijenata
      await db.beginTransaction()

      // Brisanje veza termina s klijentima
      await db.run(
        `
        DELETE FROM Termini_klijenta
        WHERE ID_termina = ?;
        `,
        [appointmentId],
        false
      ) // db.run zagrada

      // Brisanje termina samo ako pripada prijavljenom treneru
      const rezultat = await db.run(
        `
        DELETE FROM Termini
        WHERE ID_termina = ? AND ID_trenera = ?;
        `,
        [appointmentId, trainerId],
        false
      ) // rezultat zagrada

      // Provjera je li termin stvarno obrisan
      if (!rezultat.changes || rezultat.changes.changes === 0) {
        throw new Error('Termin nije pronađen ili ga nije moguće obrisati.')
      } // if zagrada

      await db.commitTransaction() // Potvrda brisanja

      return rezultat.changes.changes // Vraćanje broja obrisanih termina

    } catch (error) {
      await db.rollbackTransaction() // Poništavanje promjena ako brisanje nije uspjelo

      throw error // Prosljeđivanje greške komponenti
    } // try-catch zagrada
  } // deleteAppointment zagrada

} // AppointmentService zagrada

// Kreiranje jedne instance servisa za korištenje u Vue komponentama
const appointmentService = new AppointmentService()

// Izvoz instance servisa
export default appointmentService