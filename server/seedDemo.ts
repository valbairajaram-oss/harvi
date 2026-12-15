import 'dotenv/config';
import crypto from 'node:crypto';
import { pool } from './db.js';
import { initDatabase } from './initDb.js';

function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isoDateTimeOffset(days: number, hoursDelta = 0): string {
  const d = new Date(Date.now() + days * 86400000 + hoursDelta * 3600000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}:00`;
}

function sameMmDdBirthYear(year: number, daysOffset = 0): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${m}-${day}`;
}

async function seedDemoRecords() {
  await initDatabase();

  const [admins] = await pool.query<any[]>(
    `SELECT id FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1`
  );
  if (admins.length === 0) {
    throw new Error('No admin user found');
  }
  const adminId = admins[0].id;
  const today = isoDateOffset(0);

  const demoCustomers = [
    {
      name: 'Rameshbhai Patel',
      mobile: '9825011101',
      village: 'Gondal',
      birth_date: '1982-04-12',
      anniversary_date: '2008-11-22',
      pan_number: 'ABCPP1101A',
      business_tags: ['LIC', 'Mutual Fund'],
      notes: 'જૂનો LIC ગ્રાહક — વાર્ષિક પ્લાન 2025 સુધી ભરાયેલ છે.',
      visits: [
        {
          business_type: 'LIC',
          interaction_type: 'In-Person Visit',
          visited_at: isoDateTimeOffset(-15, 0),
          discussion_notes: 'જૂની પોલિસી બાબતે વાત થઈ, 2025 સુધીનું ભરાયેલ છે.',
          reminder_at: null,
        },
        {
          business_type: 'LIC',
          interaction_type: 'Phone Call',
          visited_at: isoDateTimeOffset(-1, 0),
          discussion_notes: 'આજે સવારે બાકી પ્રીમિયમ અને SIP ટોપ-અપ માટે કોલ કરવાનો કમિટમેન્ટ આપ્યો.',
          reminder_at: isoDateTimeOffset(0, -1), // Due right now -> triggers Alarm Popup!
          reminder_type: 'Call',
          followup_note: '2026 નું બાકી પ્રીમિયમ ₹18,500 યાદ કરાવવું',
        },
      ],
      portfolios: [
        {
          holder_name: 'Rameshbhai Patel',
          business_type: 'LIC',
          reference_number: 'LIC-8810101',
          plan_or_fund_name: 'Jeevan Anand (815)',
          amount: 18500,
          sum_assured: 500000,
          nominee_name: 'Gitaben Patel (Wife)',
          frequency: 'yearly',
          start_date: '2017-07-10',
          paid_upto_date: '2025-07-10',
          due_date: '2026-07-10', // Overdue in Dec 2026; 2027 & 2028 upcoming
          expiry_date: '2037-07-10',
          status: 'overdue',
          last_paid_date: '2025-07-12',
          meta_details: { term: 20, ppt: 20, grace_days: 30 },
        },
      ],
    },
    {
      name: 'Kiranben Shah',
      mobile: '9825011102',
      village: 'Rajkot',
      birth_date: sameMmDdBirthYear(1989, 0), // Today's Birthday!
      anniversary_date: '2015-02-14',
      pan_number: 'ABCPK1102B',
      business_tags: ['Mutual Fund'],
      notes: 'દર મહિને ₹5,000 SIP અને ટોપ-અપ માં રસ છે.',
      visits: [
        {
          business_type: 'Mutual Fund',
          interaction_type: 'WhatsApp',
          visited_at: isoDateTimeOffset(-3, 0),
          discussion_notes: 'જન્મદિવસ પર શુભેચ્છા સાથે SIP ₹2,000 વધારવા વાત કરવી.',
          reminder_at: isoDateTimeOffset(0, 2), // Later today
          reminder_type: 'Follow-Up',
          followup_note: 'SIP Top-Up વિશે વાત કરવી',
        },
      ],
      portfolios: [
        {
          holder_name: 'Kiranben Shah',
          business_type: 'Mutual Fund',
          reference_number: 'MF-440219',
          plan_or_fund_name: 'HDFC Mid-Cap Opportunities',
          amount: 5000,
          nominee_name: 'Rohan Shah (Son)',
          frequency: 'monthly',
          start_date: '2023-05-05',
          paid_upto_date: isoDateOffset(-25),
          due_date: isoDateOffset(3), // Due soon (within 5 days)
          is_sip_topup_eligible: true,
          status: 'due_soon',
          last_paid_date: isoDateOffset(-27),
          meta_details: { investment_type: 'SIP', kyc_status: 'Validated', nominee_updated: true },
        },
      ],
    },
    {
      name: 'Maheshbhai Jadeja',
      mobile: '9825011103',
      village: 'Jamnagar',
      birth_date: '1978-09-20',
      anniversary_date: '2004-05-18',
      pan_number: 'ABCPM1103C',
      business_tags: ['LIC'],
      notes: 'પત્ની ભાવનાબેનની પોલિસી પણ સાથે મેનેજ થાય છે.',
      visits: [
        {
          business_type: 'LIC',
          interaction_type: 'Phone Call',
          visited_at: isoDateTimeOffset(-2, 0),
          discussion_notes: 'ગ્રેસ પિરિયડ પૂરો થાય તે પહેલા પેમેન્ટ કરવું છે.',
          reminder_at: isoDateTimeOffset(0, 1), // Today
          reminder_type: 'Call',
          followup_note: 'અર્ધવાર્ષિક હપ્તો ગ્રેસ પિરિયડમાં ભરાવવો',
        },
      ],
      portfolios: [
        {
          holder_name: 'Bhavnaben Jadeja',
          business_type: 'LIC',
          reference_number: 'LIC-8810303',
          plan_or_fund_name: 'Jeevan Labh (936)',
          amount: 12400,
          sum_assured: 400000,
          nominee_name: 'Maheshbhai Jadeja (Husband)',
          frequency: 'half_yearly',
          start_date: '2020-06-05',
          paid_upto_date: isoDateOffset(-195),
          due_date: isoDateOffset(-12), // Within 30-day LIC grace period -> in_grace!
          expiry_date: '2036-06-05',
          status: 'in_grace',
          last_paid_date: isoDateOffset(-192),
          meta_details: { term: 16, ppt: 10, grace_days: 30 },
        },
      ],
    },
    {
      name: 'Nileshbhai Parmar',
      mobile: '9825011104',
      village: 'Jetpur',
      birth_date: '1986-01-25',
      anniversary_date: '2012-12-02',
      pan_number: 'ABCPN1104D',
      business_tags: ['Vehicle Insurance', 'LIC'],
      notes: 'Creta કાર નો વીમો આ મહિને રિન્યુ કરવાનો છે.',
      visits: [
        {
          business_type: 'Vehicle Insurance',
          interaction_type: 'In-Person Visit',
          visited_at: isoDateTimeOffset(-4, 0),
          discussion_notes: 'ICICI Lombard નો કોટેશન મોકલ્યો છે, આવતીકાલે ફાઈનલ જવાબ આપશે.',
          reminder_at: isoDateTimeOffset(1, 0), // Tomorrow -> 1-day advance alert!
          reminder_type: 'Call',
          followup_note: 'કાર વીમા રિન્યુઅલ કન્ફર્મ કરવું',
        },
      ],
      portfolios: [
        {
          holder_name: 'Nileshbhai Parmar',
          business_type: 'Vehicle Insurance',
          reference_number: 'GJ-03-MP-4545',
          plan_or_fund_name: 'ICICI Lombard — Hyundai Creta',
          amount: 14800,
          sum_assured: 750000,
          frequency: 'yearly',
          start_date: '2024-12-25',
          paid_upto_date: '2025-12-25',
          due_date: isoDateOffset(10), // Due soon in 10 days
          expiry_date: isoDateOffset(10),
          status: 'due_soon',
          last_paid_date: '2025-12-24',
          meta_details: { insurer: 'ICICI Lombard', cover_type: 'Comprehensive', vehicle_type: 'Car', ncb: '25%' },
        },
      ],
    },
    {
      name: 'Hiteshbhai Solanki',
      mobile: '9825011105',
      village: 'Morbi',
      birth_date: '1984-07-08',
      anniversary_date: sameMmDdBirthYear(2014, 0), // Today's Marriage Anniversary!
      pan_number: 'ABCPH1105E',
      business_tags: ['LIC', 'Mutual Fund'],
      notes: 'Mutual Fund KYC અપડેટ કરાવવાનું બાકી છે.',
      visits: [
        {
          business_type: 'Mutual Fund',
          interaction_type: 'Note',
          visited_at: isoDateTimeOffset(-5, 0),
          discussion_notes: 'PAN અને બેંક ચેક લઈને KYC Validated કરાવવું.',
          reminder_at: isoDateTimeOffset(1, 2), // Tomorrow -> 1-day advance alert!
          reminder_type: 'Remember',
          followup_note: 'KYC ડોક્યુમેન્ટ્સ અપલોડ કરવા',
        },
      ],
      portfolios: [
        {
          holder_name: 'Hiteshbhai Solanki',
          business_type: 'LIC',
          reference_number: 'LIC-8810505',
          plan_or_fund_name: 'Bima Jyoti (860)',
          amount: 24000,
          sum_assured: 600000,
          nominee_name: 'Rekhaben Solanki',
          frequency: 'yearly',
          start_date: '2022-03-15',
          paid_upto_date: '2026-03-15',
          due_date: '2027-03-15', // Paid
          expiry_date: '2042-03-15',
          status: 'paid',
          last_paid_date: '2026-03-12',
          meta_details: { term: 20, ppt: 15, grace_days: 30 },
        },
        {
          holder_name: 'Hiteshbhai Solanki',
          business_type: 'Mutual Fund',
          reference_number: 'MF-559011',
          plan_or_fund_name: 'SBI Bluechip Lumpsum',
          amount: 100000,
          frequency: 'one_time',
          start_date: '2025-08-10',
          paid_upto_date: '2025-08-10',
          due_date: '2025-08-10',
          status: 'paid',
          last_paid_date: '2025-08-10',
          meta_details: { investment_type: 'Lumpsum', kyc_status: 'Pending', nominee_updated: true },
        },
      ],
    },
    {
      name: 'Pravinbhai Desai',
      mobile: '9825011106',
      village: 'Junagadh',
      birth_date: '1975-11-03',
      anniversary_date: '2001-04-28',
      pan_number: 'ABCPP1106F',
      business_tags: ['LIC'],
      notes: 'ત્રિમાસિક પોલિસી લાંબા સમયથી બાકી — રિવાઈવલ કોટેશન આપવું.',
      visits: [
        {
          business_type: 'LIC',
          interaction_type: 'Phone Call',
          visited_at: isoDateTimeOffset(-10, 0),
          discussion_notes: 'બિઝનેસમાં તકલીફને કારણે 2 હપ્તા બાકી રહી ગયા છે.',
          reminder_at: null,
        },
        {
          business_type: 'LIC',
          interaction_type: 'In-Person Visit',
          visited_at: isoDateTimeOffset(-1, 0),
          discussion_notes: 'દિવાળી બોનસ આવતા રિવાઈવલ કરાવવા તૈયાર છે.',
          reminder_at: isoDateTimeOffset(0, 3),
          reminder_type: 'Follow-Up',
          followup_note: 'LIC રિવાઈવલ લેટ ફી ગણતરી આપવી',
        },
      ],
      portfolios: [
        {
          holder_name: 'Pravinbhai Desai',
          business_type: 'LIC',
          reference_number: 'LIC-8810606',
          plan_or_fund_name: 'New Money Back 20Y (920)',
          amount: 7600,
          sum_assured: 300000,
          nominee_name: 'Nayanaben Desai',
          frequency: 'quarterly',
          start_date: '2019-01-15',
          paid_upto_date: isoDateOffset(-300),
          due_date: isoDateOffset(-210), // >180 days overdue -> lapsed!
          expiry_date: '2039-01-15',
          status: 'lapsed',
          last_paid_date: isoDateOffset(-300),
          meta_details: { term: 20, ppt: 15, grace_days: 30 },
        },
      ],
    },
    {
      name: 'Ashokbhai Chauhan',
      mobile: '9825011107',
      village: 'Gondal',
      birth_date: sameMmDdBirthYear(1991, 1), // Tomorrow's Birthday!
      anniversary_date: null,
      pan_number: 'ABCPA1107G',
      business_tags: ['Vehicle Insurance', 'LIC'],
      notes: 'બાઈક વીમો એક્સપાયર થઈ ગયો છે — ઈન્સ્પેક્શન કરાવવું.',
      visits: [
        {
          business_type: 'Vehicle Insurance',
          interaction_type: 'WhatsApp',
          visited_at: isoDateTimeOffset(-2, 0),
          discussion_notes: 'RC બુક ફોટો મોકલ્યો છે, બ્રેક-ઈન ઈન્સ્પેક્શન લિંક મોકલવી.',
          reminder_at: null,
        },
      ],
      portfolios: [
        {
          holder_name: 'Ashokbhai Chauhan',
          business_type: 'Vehicle Insurance',
          reference_number: 'GJ-03-AC-9090',
          plan_or_fund_name: 'HDFC ERGO — Honda Activa',
          amount: 1950,
          sum_assured: 48000,
          frequency: 'yearly',
          start_date: '2024-11-20',
          paid_upto_date: '2024-11-20',
          due_date: isoDateOffset(-20), // Expired -> lapsed!
          expiry_date: isoDateOffset(-20),
          status: 'lapsed',
          last_paid_date: '2024-11-18',
          meta_details: { insurer: 'HDFC ERGO', cover_type: 'Comprehensive', vehicle_type: 'Two Wheeler', ncb: '0%' },
        },
        {
          holder_name: 'Ashokbhai Chauhan',
          business_type: 'LIC',
          reference_number: 'LIC-8810707',
          plan_or_fund_name: 'Jeevan Umang (945)',
          amount: 15000,
          sum_assured: 400000,
          frequency: 'yearly',
          start_date: '2021-12-30',
          paid_upto_date: '2025-12-30',
          due_date: isoDateOffset(15), // Due soon
          expiry_date: '2036-12-30',
          status: 'due_soon',
          last_paid_date: '2025-12-28',
          meta_details: { term: 15, ppt: 15, grace_days: 30 },
        },
      ],
    },
    {
      name: 'Bhaveshbhai Gajjar',
      mobile: '9825011108',
      village: 'Rajkot',
      birth_date: '1987-03-14',
      anniversary_date: '2016-06-11',
      pan_number: 'ABCPB1108H',
      business_tags: ['Mutual Fund'],
      notes: 'Mutual Fund માં નોમિની અપડેટ બાકી છે.',
      visits: [
        {
          business_type: 'Mutual Fund',
          interaction_type: 'Phone Call',
          visited_at: isoDateTimeOffset(-6, 0),
          discussion_notes: 'ગયા મહિને બેંક બેલેન્સ ઓછું હોવાથી SIP બાઉન્સ થઈ હતી.',
          reminder_at: null,
        },
      ],
      portfolios: [
        {
          holder_name: 'Bhaveshbhai Gajjar',
          business_type: 'Mutual Fund',
          reference_number: 'MF-771209',
          plan_or_fund_name: 'Parag Parikh Flexi Cap',
          amount: 7500,
          frequency: 'monthly',
          start_date: '2024-02-10',
          paid_upto_date: isoDateOffset(-45),
          due_date: isoDateOffset(-15), // Overdue SIP
          is_sip_topup_eligible: true,
          status: 'overdue',
          last_paid_date: isoDateOffset(-45),
          meta_details: { investment_type: 'SIP', kyc_status: 'Validated', nominee_updated: false },
        },
      ],
    },
    {
      name: 'Dipakbhai Vaghasiya',
      mobile: '9825011109',
      village: 'Dhoraji',
      birth_date: '1980-08-19',
      anniversary_date: '2007-02-22',
      pan_number: 'ABCPD1109J',
      business_tags: ['LIC', 'Vehicle Insurance'],
      notes: 'પુત્રી કૃપાના નામે એજ્યુકેશન પ્લાન ચાલુ છે.',
      visits: [
        {
          business_type: 'LIC',
          interaction_type: 'Note',
          visited_at: isoDateTimeOffset(-8, 0),
          discussion_notes: '2026 સુધી બધું પેમેન્ટ સમયસર ભરેલ છે.',
          reminder_at: null,
        },
      ],
      portfolios: [
        {
          holder_name: 'Krupa Vaghasiya',
          business_type: 'LIC',
          reference_number: 'LIC-8810909',
          plan_or_fund_name: 'Children Money Back (932)',
          amount: 21000,
          sum_assured: 500000,
          nominee_name: 'Dipakbhai Vaghasiya',
          frequency: 'yearly',
          start_date: '2018-04-20',
          paid_upto_date: '2026-04-20',
          due_date: '2027-04-20', // Paid
          expiry_date: '2038-04-20',
          status: 'paid',
          last_paid_date: '2026-04-18',
          meta_details: { term: 20, ppt: 20, grace_days: 30 },
        },
      ],
    },
    {
      name: 'Sureshbhai Mehta',
      mobile: '9825011110',
      village: 'Amreli',
      birth_date: '1970-10-05',
      anniversary_date: '1997-12-09',
      pan_number: 'ABCPS1110K',
      business_tags: ['LIC', 'Mutual Fund'],
      notes: 'જૂની પોલિસી મેચ્યોર થઈ ગઈ છે — પૈસા Mutual Fund માં રોકાણ કરવા વાત ચાલુ છે.',
      visits: [
        {
          business_type: 'Mutual Fund',
          interaction_type: 'In-Person Visit',
          visited_at: isoDateTimeOffset(-1, 0),
          discussion_notes: 'મેચ્યોરિટીના ₹5 લાખમાંથી ₹3 લાખ Lumpsum અને ₹10,000 SIP કરવાની વાત થઈ.',
          reminder_at: null,
        },
      ],
      portfolios: [
        {
          holder_name: 'Sureshbhai Mehta',
          business_type: 'LIC',
          reference_number: 'LIC-8811010',
          plan_or_fund_name: 'Endowment Plan (14)',
          amount: 16000,
          sum_assured: 300000,
          frequency: 'yearly',
          start_date: '2006-12-01',
          paid_upto_date: '2026-12-01',
          due_date: '2026-12-01',
          expiry_date: '2026-12-01',
          status: 'matured',
          last_paid_date: '2025-12-01',
          meta_details: { term: 20, ppt: 20, grace_days: 30 },
        },
        {
          holder_name: 'Sureshbhai Mehta',
          business_type: 'Mutual Fund',
          reference_number: 'MF-998810',
          plan_or_fund_name: 'Nippon India Large Cap',
          amount: 10000,
          frequency: 'monthly',
          start_date: '2025-01-10',
          paid_upto_date: isoDateOffset(-5),
          due_date: isoDateOffset(25), // Paid for current cycle
          is_sip_topup_eligible: true,
          status: 'paid',
          last_paid_date: isoDateOffset(-5),
          meta_details: { investment_type: 'SIP', kyc_status: 'Validated', nominee_updated: true },
        },
      ],
    },
  ];

  let insertedCustomers = 0;
  for (const item of demoCustomers) {
    const [existing] = await pool.query<any[]>(`SELECT id FROM customers WHERE mobile = ? LIMIT 1`, [
      item.mobile,
    ]);
    if (existing.length > 0) {
      console.log(`Skipping existing mobile ${item.mobile} (${item.name})`);
      continue;
    }

    const custId = crypto.randomUUID();
    await pool.query(
      `INSERT INTO customers
        (id, owner_user_id, name, mobile, village, birth_date, anniversary_date, pan_number, business_tags, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        custId,
        adminId,
        item.name,
        item.mobile,
        item.village,
        item.birth_date,
        item.anniversary_date,
        item.pan_number,
        JSON.stringify(item.business_tags),
        item.notes,
      ]
    );
    insertedCustomers++;

    for (const v of item.visits as any[]) {
      await pool.query(
        `INSERT INTO visits
          (id, customer_id, created_by_user_id, business_type, interaction_type, visited_at,
           discussion_notes, reminder_at, reminder_type, followup_note, followup_status, alarm_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')`,
        [
          crypto.randomUUID(),
          custId,
          adminId,
          v.business_type,
          v.interaction_type,
          v.visited_at,
          v.discussion_notes,
          v.reminder_at || null,
          v.reminder_type || null,
          v.followup_note || null,
        ]
      );
    }

    for (const p of item.portfolios as any[]) {
      const pid = crypto.randomUUID();
      await pool.query(
        `INSERT INTO portfolios
          (id, customer_id, holder_name, business_type, reference_number, plan_or_fund_name,
           amount, sum_assured, nominee_name, frequency, start_date, paid_upto_date, due_date,
           expiry_date, is_sip_topup_eligible, meta_details, status, last_paid_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pid,
          custId,
          p.holder_name || null,
          p.business_type,
          p.reference_number,
          p.plan_or_fund_name || null,
          p.amount,
          p.sum_assured || null,
          p.nominee_name || null,
          p.frequency,
          p.start_date || null,
          p.paid_upto_date || null,
          p.due_date,
          p.expiry_date || null,
          Boolean(p.is_sip_topup_eligible),
          p.meta_details ? JSON.stringify(p.meta_details) : null,
          p.status,
          p.last_paid_date || null,
        ]
      );

      if (p.last_paid_date) {
        await pool.query(
          `INSERT INTO payment_logs (id, portfolio_id, paid_date, amount, remarks) VALUES (?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            pid,
            p.last_paid_date,
            p.amount,
            p.paid_upto_date ? `Paid up to ${p.paid_upto_date}` : `Initial payment record (${today})`,
          ]
        );
      }
    }
  }

  console.log(`Seed complete! Inserted ${insertedCustomers} new demo customers.`);
  await pool.end();
}

seedDemoRecords().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
