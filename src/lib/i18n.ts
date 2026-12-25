import type { AppLanguage } from '../types.ts';

export interface Translations {
  langToggleLabel: string;
  langToggleAria: string;
  nav: {
    discover: string;
    search: string;
    library: string;
    browse: string;
    arabicHub: string;
    music: string;
    podcasts: string;
    audiobooks: string;
    playlists: string;
    savedItems: string;
    createFirstPlaylist: string;
  };
  header: {
    searchPlaceholder: string;
    signIn: string;
    signOut: string;
    yourLibrary: string;
    account: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    startListening: string;
    exploreArabic: string;
    browseCatalog: string;
  };
  home: {
    jumpBackIn: string;
    seeAll: string;
    viewAll: string;
    showAll: string;
    essentialMusic: string;
    essentialMusicSub: string;
    trendingSongs: string;
    trendingSongsSub: string;
    popularAlbums: string;
    popularAlbumsSub: string;
    featuredCharts: string;
    featuredChartsSub: string;
    showsPodcasts: string;
    showsPodcastsSub: string;
    audiobooks: string;
    audiobooksSub: string;
    single: string;
    album: string;
    tracks: string;
  };
  arabicHub: {
    eyebrow: string;
    title: string;
    subtitle: string;
    playAll: string;
    stationsHeading: string;
    stationsSub: string;
    nowShowingStation: string;
    loadingStation: string;
    emptyStation: string;
    trendingHeading: string;
    albumsHeading: string;
    chartsHeading: string;
    allArabicTracksHeading: string;
    backToAll: string;
  };
  footer: {
    tagline: string;
    copyright: string;
    done: string;
    groups: {
      title: string;
      items: { label: string; heading: string; body: string }[];
    }[];
  };
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    langToggleLabel: 'العربية',
    langToggleAria: 'Switch language to Arabic',
    nav: {
      discover: 'Discover',
      search: 'Search',
      library: 'Your Library',
      browse: 'Browse',
      arabicHub: 'Arabic Hub',
      music: 'Music',
      podcasts: 'Podcasts',
      audiobooks: 'Audiobooks',
      playlists: 'Playlists',
      savedItems: 'Saved Items',
      createFirstPlaylist: 'Create your first playlist',
    },
    header: {
      searchPlaceholder: 'Search songs, podcasts, audiobooks...',
      signIn: 'Sign in',
      signOut: 'Sign out',
      yourLibrary: 'Your library',
      account: 'Account',
    },
    hero: {
      eyebrow: 'Featured session · Curated listening',
      title: 'Music, podcasts, and audiobooks in one quiet room.',
      subtitle:
        'Stream millions of tracks, explore Arabic classics and modern releases, and pick up your unabridged audiobooks right where you paused.',
      startListening: 'Start listening',
      exploreArabic: 'Arabic Hub',
      browseCatalog: 'Browse catalog',
    },
    home: {
      jumpBackIn: 'Jump back in',
      seeAll: 'See all',
      viewAll: 'View all',
      showAll: 'Show all',
      essentialMusic: 'Essential Arabic singers',
      essentialMusicSub: 'Timeless voices from Fairuz, Umm Kulthum, Abdel Halim, Kadim Al Sahir, Warda, and Amr Diab',
      trendingSongs: 'Trending songs',
      trendingSongsSub: 'Top plays from Sherine, Wegz, Cairokee, Hamaki, Assala, and more',
      popularAlbums: 'Popular albums and singles',
      popularAlbumsSub: 'Full albums and singles from iconic Arabic artists',
      featuredCharts: 'Featured Charts',
      featuredChartsSub: 'Regional rankings and curated playlists across Arabic music',
      showsPodcasts: 'Arabic pop stars',
      showsPodcastsSub: 'Signature songs from Nancy Ajram, Elissa, Tamer Hosny, Mohamed Mounir, and Angham',
      audiobooks: 'Gulf, Levantine & Maghreb',
      audiobooksSub: 'Top Arabic singers including Hussain Al Jassmi, Rashed Al Majed, Saad Lamjarred, and Cheb Khaled',
      single: 'Single',
      album: 'Album',
      tracks: 'tracks',
    },
    arabicHub: {
      eyebrow: 'maxdance Arabic · الصوت العربي',
      title: 'Arabic Hub',
      subtitle:
        'Explore live regional stations from Cairo to Beirut, the Gulf, and the Maghreb alongside trending Arabic hits, full albums, and curated charts.',
      playAll: 'Play Arabic mix',
      stationsHeading: 'Arabic stations & moods',
      stationsSub: 'Tap any region or style to load fresh playable tracks instantly',
      nowShowingStation: 'Playing station',
      loadingStation: 'Loading tracks...',
      emptyStation: 'No tracks returned for this station. Try another vibe.',
      trendingHeading: 'Trending Arabic songs',
      albumsHeading: 'Popular Arabic albums & singles',
      chartsHeading: 'Featured Arabic charts',
      allArabicTracksHeading: 'Full Arabic playlist',
      backToAll: 'All Arabic',
    },
    footer: {
      tagline: 'Music, Podcasts & Audiobooks',
      copyright: '© 2026 maxdance Media. All rights reserved.',
      done: 'Done',
      groups: [
        {
          title: 'Company',
          items: [
            {
              label: 'About',
              heading: 'About maxdance',
              body: 'maxdance brings music, Arabic classics, modern releases, long-form podcasts, and unabridged audiobooks into a calm, distraction-free listening space.',
            },
            {
              label: 'Jobs',
              heading: 'Careers at maxdance',
              body: 'We hire product engineers, audio specialists, and music editors passionate about building thoughtful streaming tools for listeners and independent artists worldwide.',
            },
            {
              label: 'For the Record',
              heading: 'For the Record',
              body: 'Discover editorial stories, artist spotlights, studio notes, and quarterly updates covering catalog expansions across the Middle East, North Africa, and global genres.',
            },
          ],
        },
        {
          title: 'Communities',
          items: [
            {
              label: 'For Artists',
              heading: 'For Artists',
              body: 'Manage releases, curate featured playlists, share studio commentary, and connect directly with listeners who save and replay your albums.',
            },
            {
              label: 'Labels & Studios',
              heading: 'Labels & Studios',
              body: 'maxdance supports independent record labels, mastering houses, and regional distributors with high-clarity audio streaming and transparent catalog metadata.',
            },
            {
              label: 'Podcasters',
              heading: 'For Podcasters',
              body: 'Distribute RSS feeds directly to maxdance with chapter markers, full episode notes, playback speed controls, and cross-device listening progress.',
            },
          ],
        },
        {
          title: 'Useful links',
          items: [
            {
              label: 'Support',
              heading: 'Listener Support',
              body: 'Need help with playlists, saved libraries, or audio playback? Sign in with your Google account to keep your library backed up and accessible across devices.',
            },
            {
              label: 'Web Player',
              heading: 'maxdance Web Player',
              body: 'Stream straight from your browser with keyboard shortcuts (press Space to play or pause), queue management, variable playback speed, Arabic RTL mode, and sleep timers.',
            },
            {
              label: 'Audio Quality',
              heading: 'Audio Quality',
              body: 'Catalog previews and podcast RSS streams play directly in high clarity with seamless fallback playback whenever a remote stream is temporarily unavailable.',
            },
          ],
        },
        {
          title: 'Legal',
          items: [
            {
              label: 'Privacy Policy',
              heading: 'Privacy Policy',
              body: 'Your playlists, saved items, and listening history are isolated strictly to your own authenticated account and never shared with other users.',
            },
            {
              label: 'Terms of Use',
              heading: 'Terms of Use',
              body: 'Music, podcast, and audiobook metadata and audio previews are streamed via licensed public catalog endpoints for personal, non-commercial listening.',
            },
            {
              label: 'Accessibility',
              heading: 'Accessibility',
              body: 'maxdance is built with high-contrast dark mode typography, visible keyboard focus outlines, semantic button controls, RTL Arabic support, and reduced-motion support.',
            },
          ],
        },
      ],
    },
  },
  ar: {
    langToggleLabel: 'English',
    langToggleAria: 'تغيير اللغة إلى الإنجليزية',
    nav: {
      discover: 'اكتشف',
      search: 'بحث',
      library: 'مكتبتك',
      browse: 'تصفح',
      arabicHub: 'ركن العرب',
      music: 'الموسيقى',
      podcasts: 'البودكاست',
      audiobooks: 'الكتب الصوتية',
      playlists: 'قوائم التشغيل',
      savedItems: 'المحفوظات',
      createFirstPlaylist: 'أنشئ أول قائمة تشغيل',
    },
    header: {
      searchPlaceholder: 'ابحث عن الأغاني، البودكاست، الكتب الصوتية...',
      signIn: 'تسجيل الدخول',
      signOut: 'تسجيل الخروج',
      yourLibrary: 'مكتبتك',
      account: 'الحساب',
    },
    hero: {
      eyebrow: 'جلسة مميزة · استماع مختار',
      title: 'الموسيقى والبودكاست والكتب الصوتية في مكان واحد هادئ.',
      subtitle:
        'استمع إلى ملايين الأغاني، واستكشف روائع الطرب العربي وأحدث الإصدارات، وأكمل كتبك الصوتية من حيث توقفت تمامًا.',
      startListening: 'ابدأ الاستماع',
      exploreArabic: 'ركن العرب',
      browseCatalog: 'تصفح المكتبة',
    },
    home: {
      jumpBackIn: 'أكمل الاستماع',
      seeAll: 'عرض الكل',
      viewAll: 'عرض الكل',
      showAll: 'عرض الكل',
      essentialMusic: 'أيقونات الغناء العربي',
      essentialMusicSub: 'روائع فيروز، أم كلثوم، عبد الحليم، كاظم الساهر، وردة، وعمرو دياب',
      trendingSongs: 'الأغاني الرائجة',
      trendingSongsSub: 'الأكثر استماعًا من شيرين، ويجز، كايروكي، حماقي، أصالة والمزيد',
      popularAlbums: 'الألبومات والأغاني الفردية الشهيرة',
      popularAlbumsSub: 'ألبومات كاملة وإصدارات مميزة لأبرز نجوم الغناء العربي',
      featuredCharts: 'القوائم المميزة',
      featuredChartsSub: 'تصنيفات إقليمية وقوائم تشغيل منتقاة للموسيقى العربية',
      showsPodcasts: 'نجوم البوب العربي',
      showsPodcastsSub: 'أشهر أغاني نانسي عجرم، إليسا، تامر حسني، محمد منير، وأنغام',
      audiobooks: 'نجوم الخليج والشام والمغرب',
      audiobooksSub: 'حسين الجسمي، راشد الماجد، سعد لمجرد، الشاب خالد، ووائل كفوري',
      single: 'أغنية فردية',
      album: 'ألبوم',
      tracks: 'أغنية',
    },
    arabicHub: {
      eyebrow: 'maxdance العربية · الصوت العربي',
      title: 'ركن الموسيقى العربية',
      subtitle:
        'استكشف محطات عربية حية من القاهرة وبيروت والخليج والمغرب العربي إلى جانب الأغاني الرائجة والألبومات الكاملة والقوائم المميزة.',
      playAll: 'تشغيل الكوكتيل العربي',
      stationsHeading: 'محطات وأجواء عربية',
      stationsSub: 'اختر المنطقة أو النمط الموسيقي لتشغيل أغانٍ متجددة فورًا',
      nowShowingStation: 'المحطة الحالية',
      loadingStation: 'جارٍ تحميل الأغاني...',
      emptyStation: 'لم يتم العثور على أغانٍ لهذه المحطة. جرّب محطة أخرى.',
      trendingHeading: 'الأغاني العربية الرائجة',
      albumsHeading: 'أشهر الألبومات والأغاني الفردية العربية',
      chartsHeading: 'قوائم التوب العربية المميزة',
      allArabicTracksHeading: 'قائمة الأغاني العربية الكاملة',
      backToAll: 'كل العربي',
    },
    footer: {
      tagline: 'موسيقى، بودكاست وكتب صوتية',
      copyright: '© 2026 maxdance ميديا. جميع الحقوق محفوظة.',
      done: 'إغلاق',
      groups: [
        {
          title: 'الشركة',
          items: [
            {
              label: 'حول المنصة',
              heading: 'حول maxdance',
              body: 'يجمع maxdance الموسيقى العالمية وروائع الطرب العربي وأحدث الإصدارات والبودكاست والكتب الصوتية في تجربة استماع هادئة وخالية من التشتيت.',
            },
            {
              label: 'الوظائف',
              heading: 'الوظائف في maxdance',
              body: 'نوظف مهندسي برمجيات ومختصي صوت ومحررين موسيقيين شغوفين ببناء أدوات بث صوتي متقنة للمستمعين والفنانين المستقلين حول العالم.',
            },
            {
              label: 'الأخبار',
              heading: 'أخبار maxdance',
              body: 'تابع المقالات التحريرية، تسليط الضوء على الفنانين، وملاحظات التوسع في المكتبة العربية والعالمية.',
            },
          ],
        },
        {
          title: 'المجتمعات',
          items: [
            {
              label: 'للفنانين',
              heading: 'للفنانين',
              body: 'أدر إصداراتك، نسّق قوائم التشغيل المميزة، وتواصل مباشرة مع المستمعين الذين يحفظون ألبوماتك ويعيدون تشغيلها.',
            },
            {
              label: 'شركات الإنتاج',
              heading: 'شركات الإنتاج والاستوديوهات',
              body: 'يدعم maxdance شركات الإنتاج المستقلة والموزعين الإقليميين ببث صوتي نقي وبيانات وصفية دقيقة للألبومات.',
            },
            {
              label: 'صنّاع البودكاست',
              heading: 'لصنّاع البودكاست',
              body: 'انشر حلقات البودكاست عبر RSS مباشرة إلى maxdance مع دعم الفصول والتحكم في سرعة التشغيل ومزامنة التقدم.',
            },
          ],
        },
        {
          title: 'روابط مفيدة',
          items: [
            {
              label: 'الدعم',
              heading: 'دعم المستمعين',
              body: 'هل تحتاج مساعدة في قوائم التشغيل أو المكتبة المحفوظة أو التشغيل؟ سجّل الدخول بحساب Google لمزامنة مكتبتك عبر جميع أجهزتك.',
            },
            {
              label: 'مشغّل الويب',
              heading: 'مشغّل الويب maxdance',
              body: 'استمع مباشرة من المتصفح مع اختصارات لوحة المفاتيح، وإدارة قائمة الانتظار، وتغيير سرعة التشغيل، ودعم العربية الكامل من اليمين إلى اليسار، ومؤقت النوم.',
            },
            {
              label: 'جودة الصوت',
              heading: 'جودة الصوت',
              body: 'يتم بث المقاطع والبودكاست بجودة واضحة مع بديل صوتي تلقائي سلس في حال تعذر الوصول المؤقت إلى أحد الروابط.',
            },
          ],
        },
        {
          title: 'قانوني',
          items: [
            {
              label: 'سياسة الخصوصية',
              heading: 'سياسة الخصوصية',
              body: 'تُحفظ قوائم التشغيل والمحفوظات وسجل الاستماع بشكل معزول تمامًا لحسابك الخاص ولا تتم مشاركتها مع أي مستخدم آخر.',
            },
            {
              label: 'شروط الاستخدام',
              heading: 'شروط الاستخدام',
              body: 'يتم بث بيانات الموسيقى والبودكاست والكتب الصوتية عبر واجهات كتالوج عامة مرخصة للاستخدام الشخصي غير التجاري.',
            },
            {
              label: 'إمكانية الوصول',
              heading: 'إمكانية الوصول',
              body: 'تم تصميم maxdance بتباين عالٍ في الوضع الداكن، ومؤشرات تركيز واضحة للوحة المفاتيح، ودعم كامل للغة العربية واتجاه RTL.',
            },
          ],
        },
      ],
    },
  },
};
