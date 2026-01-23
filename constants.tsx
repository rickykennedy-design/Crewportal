
import { Shift } from './types';

export const STANDARD_QUALIFICATIONS = [
  "SPA Safety Passport",
  "IPAF 3a (Mobile Vertical)",
  "IPAF 3b (Mobile Boom)",
  "IPAF 1b (Static Boom)",
  "PASMA (Tower Scaffolds)",
  "Emergency First Aid at Work",
  "Full First Aid at Work (3 Day)",
  "NRC Level 2 Rigger",
  "NRC Level 3 Rigger",
  "BS7909 Temporary Electrical Systems",
  "Forklift Counterbalance",
  "Telehandler",
  "CSCS Green Card",
  "Manual Handling Cert",
  "Working at Height",
  "Fire Marshal",
  "MHFA (Mental Health First Aid)"
];

export const SAFETY_MANUAL = `
ABTT PHYSICAL & MENTAL HEALTH GUIDANCE (S.T.A.G.E.C.R.E.W)

S IS FOR SLEEP:
- Sleep is vital for cognitive and physical tasks. 13% of work injuries are sleep-related.
- Wakefulness >17 hours equates to the legal alcohol limit for driving.
- Establish a routine 7 days a week. Avoid electronics before bed.

T IS FOR TRAINING AND TECHNIQUE:
- Understand risks, comply with training, and report issues.
- Personal responsibility for own safety and colleagues.
- Use RAMP for warm-ups (Raise, Activate, Mobilise, Prepare).

A IS FOR APPETITE:
- Maintain healthy eating/drinking. Shift work disrupts circadian rhythms.
- Avoid ultra-processed foods (UPF) which exacerbate long-term health issues.
- Stay hydrated (6-8 glasses of water/day).

G IS FOR GOOD HYGIENE:
- Wash hands regularly (Wet, Soap, Palm to Palm, Interlaced, Backs of fingers, Thumbs, Nails, Rinse, Dry).
- Clean shared tools/equipment. Maintain costume/prop hygiene.

E IS FOR ENVIRONMENT:
- Ensure clear pathways, adequate lighting, and functional heating/cooling.
- Be aware of chemical hazards (paints, solvents, fog/haze machines).

C IS FOR CLINICAL SUPPORT:
- Seek early clinical assessment for issues. Pay attention to early warning signs.
- Management facilitates access to healthcare and first aid.

R IS FOR REST AND RECOVERY:
- Frequent short breaks are more effective than fewer long ones.
- Practice relaxation techniques. Follow Working Time Regulations (11-hour break between shifts).

E IS FOR EXERCISE:
- Maintain physical fitness (aerobic and strengthening).
- Use "Movement Snacks" (short bursts of exercise like 20 squats) during busy days.

W IS FOR WARM-UPS:
- Warm up before start of physical work to prepare muscles and joints.
- Reduces risk of sustaining muscle/tendon injury.
`;

export const TAX_DECLARATION_TEXT = `Health and Safety Declaration for Event Crew

By ticking this box I hereby declare that I have read, understood, and will comply with all health and safety policies and procedures provided by the client for the duration of the event.

I confirm that I am physically fit to perform my duties and have no medical conditions that would prevent me from safely participating in event activities.

I will immediately report any accidents, hazards, or unsafe conditions to my supervisor and follow all safety instructions and guidelines.

I understand that my safety and the safety of my colleagues is a top priority.

I understand that this shift is provided on a freelance basis and it's my responsibility to work safely and have correct PPE, insurance (where required) and follow all local tax laws`;

export const HEALTH_SAFETY_DECLARATION_TEXT = `I, agree to abide by the following rules while working on any event or production:

1. No Photography or Recording
Crew members are not permitted to take photos, videos, or recordings while on shift unless specifically authorized by management.

2. No Alcohol or Drugs
The possession, consumption, or being under the influence of alcohol or illegal substances while on duty is strictly prohibited.
Prescription medication must only be taken as prescribed and must not impair safe performance of duties.

3. Professional Conduct
I will maintain a professional attitude and behavior at all times during my shift.

I understand that failure to comply with these rules may result in removal from the event and/or termination of my engagement with the client`;

// MOCK DATA REMOVED to ensure only Admin created shifts are shown.
export const MOCK_SHIFTS: Shift[] = [];
