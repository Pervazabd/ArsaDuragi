// Text of the privacy policy page (/privacy). It describes what the site really does - keep it in step with
// the code when that changes (new data collected, a new outside service, analytics...).
// {email} is replaced with siteInfo.email.

export const PRIVACY_UPDATED = "2026-12-09";

export const privacyContent = {
    az: {
        title: "Məxfilik siyasəti",
        updated: "Son yenilənmə: {date}",
        intro: "Arsa Durağı saytdan istifadə edərkən bizə etibar etdiyiniz fərdi məlumatlara hörmətlə yanaşır. Bu səhifədə hansı məlumatları topladığımız, nə üçün istifadə etdiyimiz, kimlərlə paylaşdığımız və hansı hüquqlara malik olduğunuz izah olunur.",
        sections: [
            {
                heading: "Topladığımız məlumatlar",
                items: [
                    "Hesab: ad və soyad, e-poçt ünvanı (Gmail), telefon nömrəsi (istəyə bağlı) və şifrə. Şifrə heç vaxt açıq şəkildə saxlanılmır, yalnız geri çevrilməz şəkildə şifrələnir.",
                    "Əlaqə forması: ad, telefon, e-poçt, mövzu və mesajınızın mətni.",
                    "Favoritlər: yadda saxladığınız elanlar.",
                    "Texniki məlumatlar: IP ünvanı və brauzerin göndərdiyi standart məlumatlar. IP ünvanı şifrə təxmin etmə və spam cəhdlərini dayandırmaq üçün istifadə olunur.",
                ],
            },
            {
                heading: "Məlumatlardan necə istifadə edirik",
                items: [
                    "Hesab yaratmaq, daxil olmaq və e-poçt ünvanınızı 6 rəqəmli kodla təsdiqləmək.",
                    "Mesajlarınıza cavab vermək və elanlarla bağlı sizinlə əlaqə saxlamaq.",
                    "Saytın və hesabların təhlükəsizliyini qorumaq.",
                    "Məlumatlarınızı satmırıq və reklam məqsədilə istifadə etmirik.",
                ],
            },
            {
                heading: "Cookie-lər və brauzer yaddaşı",
                items: [
                    "Yalnız saytın işləməsi üçün zəruri olanlardan istifadə edirik: girişinizi saxlayan təhlükəsiz cookie (JavaScript onu oxuya bilmir), brauzer yaddaşında isə dil seçiminiz və giriş sessiyanız.",
                    "Reklam, izləmə və ya analitika cookie-ləri istifadə olunmur.",
                ],
            },
            {
                heading: "Kənar xidmətlər",
                items: [
                    "Sayt aşağıdakı xidmətlərin köməyi ilə işləyir. Onlar məlumatları yalnız bizim adımıza və saytın işləməsi üçün emal edir; serverləri Azərbaycandan kənarda yerləşə bilər.",
                    "Cloudflare (saytın özü və elan şəkilləri), Render (server), Neon (verilənlər bazası), Gmail (təsdiq kodlarının və bildirişlərin göndərilməsi).",
                    "Google Maps və Google Fonts (xəritələr və şriftlər): bu xidmətlər səhifəni açarkən IP ünvanınızı görür.",
                ],
            },
            {
                heading: "Məlumatlar nə qədər saxlanılır",
                items: [
                    "Hesab məlumatları hesabınızı silənə qədər saxlanılır.",
                    "Hesabı sildikdə ad, e-poçt, telefon, şifrə və favoritləriniz silinir.",
                    "Təsdiq kodları 30 dəqiqə etibarlıdır və qısa müddət sonra silinir.",
                    "Əlaqə mesajları cavablandırılıb lazım olmadıqda silinir.",
                ],
            },
            {
                heading: "Hüquqlarınız",
                items: [
                    "Profil səhifəsində məlumatlarınızı görə və düzəldə bilərsiniz.",
                    "Profil səhifəsində hesabınızı istənilən vaxt silə bilərsiniz.",
                    "Məlumatlarınızla bağlı istənilən sual və ya tələb üçün {email} ünvanına yazın.",
                ],
            },
            {
                heading: "Uşaqlar",
                items: ["Sayt 18 yaşından kiçik şəxslər üçün nəzərdə tutulmayıb."],
            },
            {
                heading: "Dəyişikliklər",
                items: ["Bu siyasət yenilənə bilər. Son dəyişikliyin tarixi səhifənin yuxarısında göstərilir."],
            },
        ],
    },
    tr: {
        title: "Gizlilik politikası",
        updated: "Son güncelleme: {date}",
        intro: "Arsa Durağı, siteyi kullanırken bize emanet ettiğiniz kişisel verilere saygı gösterir. Bu sayfada hangi verileri topladığımız, ne için kullandığımız, kimlerle paylaştığımız ve haklarınız açıklanır.",
        sections: [
            {
                heading: "Topladığımız veriler",
                items: [
                    "Hesap: ad soyad, e-posta adresi (Gmail), telefon numarası (isteğe bağlı) ve şifre. Şifre asla açık olarak saklanmaz, yalnızca geri döndürülemez şekilde şifrelenir.",
                    "İletişim formu: ad, telefon, e-posta, konu ve mesajınızın metni.",
                    "Favoriler: kaydettiğiniz ilanlar.",
                    "Teknik veriler: IP adresi ve tarayıcının gönderdiği standart bilgiler. IP adresi şifre tahmini ve spam girişimlerini durdurmak için kullanılır.",
                ],
            },
            {
                heading: "Verileri nasıl kullanıyoruz",
                items: [
                    "Hesap oluşturmak, giriş yapmak ve e-posta adresinizi 6 haneli kodla doğrulamak.",
                    "Mesajlarınıza yanıt vermek ve ilanlarla ilgili sizinle iletişime geçmek.",
                    "Sitenin ve hesapların güvenliğini korumak.",
                    "Verilerinizi satmıyoruz ve reklam amacıyla kullanmıyoruz.",
                ],
            },
            {
                heading: "Çerezler ve tarayıcı depolaması",
                items: [
                    "Yalnızca sitenin çalışması için gerekli olanları kullanırız: oturumunuzu koruyan güvenli bir çerez (JavaScript tarafından okunamaz), tarayıcı depolamasında ise dil tercihiniz ve oturum bilginiz.",
                    "Reklam, takip veya analitik çerezleri kullanılmaz.",
                ],
            },
            {
                heading: "Üçüncü taraf hizmetler",
                items: [
                    "Site aşağıdaki hizmetlerin yardımıyla çalışır. Bu hizmetler verileri yalnızca bizim adımıza ve sitenin çalışması için işler; sunucuları Azerbaycan dışında bulunabilir.",
                    "Cloudflare (sitenin kendisi ve ilan fotoğrafları), Render (sunucu), Neon (veritabanı), Gmail (doğrulama kodları ve bildirimlerin gönderilmesi).",
                    "Google Maps ve Google Fonts (haritalar ve yazı tipleri): bu hizmetler sayfa açılırken IP adresinizi görür.",
                ],
            },
            {
                heading: "Veriler ne kadar saklanır",
                items: [
                    "Hesap bilgileri, hesabınızı silene kadar saklanır.",
                    "Hesabınızı sildiğinizde adınız, e-postanız, telefonunuz, şifreniz ve favorileriniz silinir.",
                    "Doğrulama kodları 30 dakika geçerlidir ve kısa süre sonra silinir.",
                    "İletişim mesajları yanıtlandıktan sonra gerek kalmadığında silinir.",
                ],
            },
            {
                heading: "Haklarınız",
                items: [
                    "Profil sayfasında bilgilerinizi görebilir ve düzeltebilirsiniz.",
                    "Profil sayfasında hesabınızı istediğiniz zaman silebilirsiniz.",
                    "Verilerinizle ilgili her türlü soru veya talep için {email} adresine yazın.",
                ],
            },
            {
                heading: "Çocuklar",
                items: ["Site 18 yaşından küçükler için tasarlanmamıştır."],
            },
            {
                heading: "Değişiklikler",
                items: ["Bu politika güncellenebilir. Son değişikliğin tarihi sayfanın üstünde gösterilir."],
            },
        ],
    },
    en: {
        title: "Privacy policy",
        updated: "Last updated: {date}",
        intro: "Arsa Durağı respects the personal data you entrust to us when you use this website. This page explains what we collect, why we use it, who we share it with and what your rights are.",
        sections: [
            {
                heading: "What we collect",
                items: [
                    "Account: full name, e-mail address (Gmail), phone number (optional) and password. The password is never stored in readable form, only as an irreversible hash.",
                    "Contact form: name, phone, e-mail, subject and the text of your message.",
                    "Favourites: the listings you save.",
                    "Technical data: IP address and the standard information every browser sends. The IP address is used to stop password guessing and spam.",
                ],
            },
            {
                heading: "How we use it",
                items: [
                    "To create your account, sign you in and confirm your e-mail address with a 6-digit code.",
                    "To answer your messages and contact you about listings.",
                    "To keep the website and the accounts secure.",
                    "We do not sell your data and do not use it for advertising.",
                ],
            },
            {
                heading: "Cookies and browser storage",
                items: [
                    "We only use what the website needs to work: a secure cookie that keeps you signed in (JavaScript cannot read it) and, in browser storage, your language choice and your sign-in session.",
                    "No advertising, tracking or analytics cookies are used.",
                ],
            },
            {
                heading: "Outside services",
                items: [
                    "The website runs with the help of the services below. They process data only on our behalf and only to run the website; their servers may be located outside Azerbaijan.",
                    "Cloudflare (the website itself and listing photos), Render (server), Neon (database), Gmail (sending verification codes and notifications).",
                    "Google Maps and Google Fonts (maps and fonts): these services see your IP address when a page loads.",
                ],
            },
            {
                heading: "How long we keep data",
                items: [
                    "Account data is kept until you delete your account.",
                    "When you delete your account, your name, e-mail, phone, password and favourites are removed.",
                    "Verification codes are valid for 30 minutes and are deleted shortly afterwards.",
                    "Contact messages are deleted once they have been answered and are no longer needed.",
                ],
            },
            {
                heading: "Your rights",
                items: [
                    "You can see and correct your data on your profile page.",
                    "You can delete your account at any time on your profile page.",
                    "For any question or request about your data, write to {email}.",
                ],
            },
            {
                heading: "Children",
                items: ["The website is not intended for people under 18."],
            },
            {
                heading: "Changes",
                items: ["This policy may be updated. The date of the last change is shown at the top of this page."],
            },
        ],
    },
    de: {
        title: "Datenschutzerklärung",
        updated: "Zuletzt aktualisiert: {date}",
        intro: "Arsa Durağı respektiert die personenbezogenen Daten, die Sie uns bei der Nutzung dieser Website anvertrauen. Diese Seite erklärt, welche Daten wir erheben, wofür wir sie verwenden, mit wem wir sie teilen und welche Rechte Sie haben.",
        sections: [
            {
                heading: "Welche Daten wir erheben",
                items: [
                    "Konto: Vor- und Nachname, E-Mail-Adresse (Gmail), Telefonnummer (freiwillig) und Passwort. Das Passwort wird nie lesbar gespeichert, sondern nur als nicht umkehrbarer Hash.",
                    "Kontaktformular: Name, Telefon, E-Mail, Betreff und der Text Ihrer Nachricht.",
                    "Favoriten: die Anzeigen, die Sie speichern.",
                    "Technische Daten: IP-Adresse und die üblichen Angaben, die jeder Browser sendet. Die IP-Adresse dient dazu, das Erraten von Passwörtern und Spam zu verhindern.",
                ],
            },
            {
                heading: "Wofür wir die Daten verwenden",
                items: [
                    "Um Ihr Konto anzulegen, Sie anzumelden und Ihre E-Mail-Adresse mit einem 6-stelligen Code zu bestätigen.",
                    "Um Ihre Nachrichten zu beantworten und Sie zu Anzeigen zu kontaktieren.",
                    "Um die Website und die Konten zu schützen.",
                    "Wir verkaufen Ihre Daten nicht und nutzen sie nicht für Werbung.",
                ],
            },
            {
                heading: "Cookies und Browserspeicher",
                items: [
                    "Wir verwenden nur, was für den Betrieb der Website nötig ist: ein sicheres Cookie, das Sie angemeldet hält (JavaScript kann es nicht lesen), und im Browserspeicher Ihre Sprachwahl und Ihre Anmeldesitzung.",
                    "Es werden keine Werbe-, Tracking- oder Analyse-Cookies verwendet.",
                ],
            },
            {
                heading: "Externe Dienste",
                items: [
                    "Die Website läuft mit Hilfe der folgenden Dienste. Sie verarbeiten Daten nur in unserem Auftrag und nur für den Betrieb der Website; ihre Server können außerhalb Aserbaidschans stehen.",
                    "Cloudflare (die Website selbst und Fotos der Anzeigen), Render (Server), Neon (Datenbank), Gmail (Versand von Bestätigungscodes und Benachrichtigungen).",
                    "Google Maps und Google Fonts (Karten und Schriften): Diese Dienste sehen Ihre IP-Adresse, wenn eine Seite geladen wird.",
                ],
            },
            {
                heading: "Wie lange wir Daten speichern",
                items: [
                    "Kontodaten werden gespeichert, bis Sie Ihr Konto löschen.",
                    "Wenn Sie Ihr Konto löschen, werden Name, E-Mail, Telefon, Passwort und Favoriten entfernt.",
                    "Bestätigungscodes sind 30 Minuten gültig und werden kurz danach gelöscht.",
                    "Kontaktnachrichten werden gelöscht, sobald sie beantwortet und nicht mehr nötig sind.",
                ],
            },
            {
                heading: "Ihre Rechte",
                items: [
                    "Auf Ihrer Profilseite können Sie Ihre Daten einsehen und berichtigen.",
                    "Auf Ihrer Profilseite können Sie Ihr Konto jederzeit löschen.",
                    "Für Fragen oder Anliegen zu Ihren Daten schreiben Sie an {email}.",
                ],
            },
            {
                heading: "Kinder",
                items: ["Die Website richtet sich nicht an Personen unter 18 Jahren."],
            },
            {
                heading: "Änderungen",
                items: ["Diese Erklärung kann aktualisiert werden. Das Datum der letzten Änderung steht oben auf dieser Seite."],
            },
        ],
    },
    es: {
        title: "Política de privacidad",
        updated: "Última actualización: {date}",
        intro: "Arsa Durağı respeta los datos personales que nos confía al usar este sitio web. Esta página explica qué datos recopilamos, para qué los usamos, con quién los compartimos y cuáles son sus derechos.",
        sections: [
            {
                heading: "Qué datos recopilamos",
                items: [
                    "Cuenta: nombre y apellidos, correo electrónico (Gmail), número de teléfono (opcional) y contraseña. La contraseña nunca se guarda de forma legible, solo como un hash irreversible.",
                    "Formulario de contacto: nombre, teléfono, correo, asunto y el texto de su mensaje.",
                    "Favoritos: los anuncios que guarda.",
                    "Datos técnicos: dirección IP y la información estándar que envía cualquier navegador. La IP se usa para frenar intentos de adivinar contraseñas y el spam.",
                ],
            },
            {
                heading: "Cómo usamos los datos",
                items: [
                    "Para crear su cuenta, iniciar sesión y confirmar su correo con un código de 6 dígitos.",
                    "Para responder a sus mensajes y contactarle sobre los anuncios.",
                    "Para proteger el sitio web y las cuentas.",
                    "No vendemos sus datos ni los usamos con fines publicitarios.",
                ],
            },
            {
                heading: "Cookies y almacenamiento del navegador",
                items: [
                    "Solo usamos lo necesario para que el sitio funcione: una cookie segura que mantiene su sesión (JavaScript no puede leerla) y, en el almacenamiento del navegador, su idioma y su sesión.",
                    "No se usan cookies de publicidad, seguimiento ni analítica.",
                ],
            },
            {
                heading: "Servicios externos",
                items: [
                    "El sitio funciona con ayuda de los servicios siguientes. Tratan los datos solo en nuestro nombre y solo para el funcionamiento del sitio; sus servidores pueden estar fuera de Azerbaiyán.",
                    "Cloudflare (el sitio y las fotos de los anuncios), Render (servidor), Neon (base de datos), Gmail (envío de códigos de verificación y avisos).",
                    "Google Maps y Google Fonts (mapas y tipografías): estos servicios ven su dirección IP al cargar una página.",
                ],
            },
            {
                heading: "Cuánto tiempo guardamos los datos",
                items: [
                    "Los datos de la cuenta se guardan hasta que usted la elimine.",
                    "Al eliminar la cuenta se borran su nombre, correo, teléfono, contraseña y favoritos.",
                    "Los códigos de verificación son válidos 30 minutos y se eliminan poco después.",
                    "Los mensajes de contacto se eliminan una vez respondidos y cuando ya no son necesarios.",
                ],
            },
            {
                heading: "Sus derechos",
                items: [
                    "En su página de perfil puede ver y corregir sus datos.",
                    "En su página de perfil puede eliminar su cuenta en cualquier momento.",
                    "Para cualquier pregunta o solicitud sobre sus datos, escriba a {email}.",
                ],
            },
            {
                heading: "Menores",
                items: ["El sitio no está dirigido a menores de 18 años."],
            },
            {
                heading: "Cambios",
                items: ["Esta política puede actualizarse. La fecha del último cambio aparece en la parte superior de esta página."],
            },
        ],
    },
    ru: {
        title: "Политика конфиденциальности",
        updated: "Последнее обновление: {date}",
        intro: "Arsa Durağı бережно относится к персональным данным, которые вы доверяете нам при использовании сайта. На этой странице объясняется, какие данные мы собираем, для чего используем, кому передаём и какие у вас права.",
        sections: [
            {
                heading: "Какие данные мы собираем",
                items: [
                    "Аккаунт: имя и фамилия, адрес электронной почты (Gmail), номер телефона (по желанию) и пароль. Пароль никогда не хранится в открытом виде — только в виде необратимого хеша.",
                    "Форма обратной связи: имя, телефон, e-mail, тема и текст сообщения.",
                    "Избранное: объявления, которые вы сохраняете.",
                    "Технические данные: IP-адрес и стандартная информация, которую передаёт браузер. IP-адрес используется, чтобы останавливать подбор паролей и спам.",
                ],
            },
            {
                heading: "Как мы используем данные",
                items: [
                    "Чтобы создать аккаунт, выполнить вход и подтвердить e-mail 6-значным кодом.",
                    "Чтобы отвечать на ваши сообщения и связываться с вами по объявлениям.",
                    "Чтобы защищать сайт и аккаунты.",
                    "Мы не продаём ваши данные и не используем их для рекламы.",
                ],
            },
            {
                heading: "Cookie и хранилище браузера",
                items: [
                    "Мы используем только необходимое для работы сайта: защищённый cookie, который сохраняет вход (JavaScript не может его прочитать), а в хранилище браузера — выбранный язык и сессию входа.",
                    "Рекламные, отслеживающие и аналитические cookie не используются.",
                ],
            },
            {
                heading: "Сторонние сервисы",
                items: [
                    "Сайт работает с помощью следующих сервисов. Они обрабатывают данные только от нашего имени и только для работы сайта; их серверы могут находиться за пределами Азербайджана.",
                    "Cloudflare (сам сайт и фотографии объявлений), Render (сервер), Neon (база данных), Gmail (отправка кодов подтверждения и уведомлений).",
                    "Google Maps и Google Fonts (карты и шрифты): эти сервисы видят ваш IP-адрес при загрузке страницы.",
                ],
            },
            {
                heading: "Сколько хранятся данные",
                items: [
                    "Данные аккаунта хранятся до удаления аккаунта.",
                    "При удалении аккаунта удаляются имя, e-mail, телефон, пароль и избранное.",
                    "Коды подтверждения действуют 30 минут и вскоре удаляются.",
                    "Сообщения обратной связи удаляются после ответа, когда они больше не нужны.",
                ],
            },
            {
                heading: "Ваши права",
                items: [
                    "На странице профиля вы можете просматривать и исправлять свои данные.",
                    "На странице профиля вы можете в любой момент удалить аккаунт.",
                    "По любым вопросам и запросам о ваших данных пишите на {email}.",
                ],
            },
            {
                heading: "Дети",
                items: ["Сайт не предназначен для лиц младше 18 лет."],
            },
            {
                heading: "Изменения",
                items: ["Эта политика может обновляться. Дата последнего изменения указана в начале страницы."],
            },
        ],
    },
};
