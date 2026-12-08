const DATA={
 today:'2026-12-08',
 people:{
  maya:{name:'Maya Iyer',role:'Engineering',spaces:['company','eng','product','acme']},
  dev:{name:'Dev Malhotra',role:'Sales lead',spaces:['company','sales','acme','northwind']},
  priya:{name:'Priya Nair',role:'COO · Admin',spaces:['company','eng','product','sales','lead','acme','northwind']},
  sam:{name:'Sam Okafor',role:'Contractor',spaces:['acme']},
  lena:{name:'Lena Fischer',role:'Product',spaces:['company','product','eng']}
 },
 personas:['maya','dev','priya','sam'],
 spaces:{
  company:{name:'Company',kind:'Everyone',rule:'Visible to all employees. Not visible to guests.'},
  eng:{name:'Engineering',kind:'Team',rule:'Open to Product. Answers leave the team freely.'},
  product:{name:'Product',kind:'Team',rule:'Open to Engineering. Answers leave the team freely.'},
  sales:{name:'Sales',kind:'Team · Restricted',rule:'Commercial terms need owner approval to leave this space.'},
  lead:{name:'Leadership',kind:'Confidential',rule:'Nothing leaves without approval from Priya Nair.'},
  acme:{name:'Client · Acme',kind:'Client vault',rule:'Never mixed with other clients. Guests see only this space.'},
  northwind:{name:'Client · Northwind',kind:'Client vault',rule:'Never mixed with other clients. EU data only.'}
 },
 facts:[
  {id:'f1',doc:'d2',quote:'we move the primary database to Postgres 16 and drop MongoDB',space:'eng',owner:'maya',src:['Meeting','Architecture review'],date:'2025-03-14',status:'current',text:'The primary database is Postgres 16. MongoDB was dropped because reporting needed joins.',replaces:'The primary database is MongoDB.',tags:'postgres mongo database db chose decision why'},
  {id:'f0',space:'eng',owner:'maya',src:['Notion','Architecture notes'],date:'2024-06-02',status:'superseded',text:'The primary database is MongoDB.',tags:'database'},
  {id:'f2',doc:'d3',quote:'Deploys go out Tuesday and Thursday at 14:00 UTC. No Friday deploys',space:'eng',owner:'maya',src:['Slack','#eng-release'],date:'2026-11-03',status:'current',text:'Deploys go out Tuesday and Thursday at 14:00 UTC. No Friday deploys.',tags:'deploy release ship schedule when'},
  {id:'f3',doc:'d4',quote:'Each workspace may make 600 requests per minute',space:'eng',owner:'maya',src:['GitHub','api/README.md'],date:'2026-11-20',status:'current',auto:true,replaces:'The API rate limit is 300 requests per minute per workspace.',text:'The API rate limit is 600 requests per minute per workspace.',tags:'api rate limit throttle'},
  {id:'f4',doc:'d5',quote:'the API allows 300 requests per minute per workspace',space:'product',owner:'lena',src:['Notion','API guide'],date:'2026-04-09',status:'superseded',text:'The API rate limit is 300 requests per minute per workspace.',tags:'api rate limit throttle'},
  {id:'f5',space:'eng',owner:'maya',src:['Notion','On-call handbook'],date:'2026-09-01',status:'current',text:'On-call rotates every Monday at 09:00 IST. The outgoing engineer writes the handover note.',tags:'oncall on-call rotation handover pager'},
  {id:'f6',space:'product',owner:'lena',src:['Figma','Checkout / v2 / Final'],date:'2026-12-01',status:'current',text:'Checkout v2 ships on 19 January 2027. The final design is the Figma frame “Checkout / v2 / Final”.',tags:'checkout launch ship date design figma screen'},
  {id:'f7',doc:'d8',quote:'The free plan is limited to 3 projects',space:'product',owner:'lena',src:['OneDrive','Pricing 2026.docx'],date:'2026-01-15',status:'current',text:'The free plan is limited to 3 projects.',tags:'free plan limit pricing projects'},
  {id:'f8',space:'product',owner:'lena',src:['Meeting','October planning'],date:'2026-10-22',status:'current',text:'No mobile app before Q3 2027. Decided at October planning; web performance comes first.',tags:'mobile app roadmap ios android decision why'},
  {id:'f9',doc:'d6',quote:'Acme renews on 1 March 2027 at $84,000 a year',space:'sales',owner:'dev',src:['Gmail','Re: Acme renewal'],date:'2026-11-28',status:'current',text:'Acme renews on 1 March 2027 at $84,000 a year, with a 10% discount approved by Dev.',tags:'acme renewal price contract cost discount amount'},
  {id:'f10',space:'sales',owner:'dev',src:['Notion','Sales playbook'],date:'2026-08-12',status:'current',text:'The standard discount ceiling is 15%. Anything above needs approval from Priya.',tags:'discount ceiling approval pricing max'},
  {id:'f11',space:'sales',owner:'dev',src:['HubSpot','Northwind deal'],date:'2026-11-10',status:'current',text:'The Northwind pilot covers 40 seats until 28 February 2027.',tags:'northwind pilot seats trial'},
  {id:'f12',doc:'d7',quote:'You will have SSO by the end of February 2027',space:'acme',owner:'dev',src:['Meeting','Acme QBR call'],date:'2026-11-18',status:'current',text:'Acme was promised SSO by the end of February 2027.',tags:'acme promise promised sso commitment deadline'},
  {id:'f13',space:'acme',owner:'dev',src:['Google Doc','Acme brand guide'],date:'2026-07-04',status:'current',text:'Acme copy uses British spelling and no exclamation marks.',tags:'acme brand voice tone copy style writing'},
  {id:'f14',space:'acme',owner:'sam',src:['Slack','#acme-shared'],date:'2026-10-06',status:'current',text:'The Acme weekly sync is Wednesday at 15:30 IST. Sam owns the status note.',tags:'acme sync meeting weekly status when'},
  {id:'f15',space:'northwind',owner:'dev',src:['Gmail','Northwind security review'],date:'2026-10-30',status:'current',text:'Northwind requires all data to stay in the EU region.',tags:'northwind eu data residency region security'},
  {id:'f16',space:'northwind',owner:'dev',src:['Meeting','Northwind kickoff'],date:'2026-10-12',status:'current',text:'Northwind’s approver for copy is Ingrid Solberg.',tags:'northwind approver approval copy signoff who'},
  {id:'f17',space:'lead',owner:'priya',src:['Meeting','Leadership weekly'],date:'2026-11-25',status:'current',text:'Non-engineering hiring is frozen until the Series A closes.',tags:'hiring freeze headcount hire recruit'},
  {id:'f18',doc:'d1',quote:'Refunds are given in full within 30 days of purchase, no questions asked',space:'company',owner:'priya',src:['Notion','Policies'],date:'2026-02-01',status:'current',text:'Refunds are given in full within 30 days, no questions asked.',tags:'refund policy money back'},
  {id:'f19',doc:'d1',quote:'Expense reports are due by the 5th of each month',space:'company',owner:'priya',src:['Notion','Policies'],date:'2026-02-01',status:'current',text:'Expense reports are due by the 5th of each month.',tags:'expense report reimbursement due'},
  {id:'f20',space:'company',owner:'priya',src:['Slack','#announcements'],date:'2026-12-02',status:'current',text:'The office is closed from 24 December to 1 January.',tags:'office closed holiday leave break'}
 ],
 docs:[
  {id:'d1',title:'Policies',src:'Notion',path:'Company wiki / Policies',space:'company',edited:'2026-02-01',paras:[
    'This page is the single place for company-wide policies. If something here is out of date, tell Priya.',
    'Refunds are given in full within 30 days of purchase, no questions asked. After 30 days, refunds are at the discretion of the support lead.',
    'Expense reports are due by the 5th of each month. Late reports roll into the next cycle.',
    'Laptops are replaced every three years. Ask IT for a replacement if yours is older than that.',
    'Travel is booked through the shared account. Flights over six hours may be booked in premium economy.']},
  {id:'d2',title:'Architecture review',src:'Meeting',path:'Recorded 14 Mar 2025 · 42 min · transcript',space:'eng',edited:'2025-03-14',paras:[
    'Maya: Reporting is the problem. Every dashboard needs joins and we are faking them in application code.',
    'Arjun: We could add a reporting replica, but that is two systems to run.',
    'Maya: Then we move the primary database to Postgres 16 and drop MongoDB. Reporting needs joins and I do not want two stores.',
    'Arjun: Agreed. I will write up the migration plan by Friday.',
    'Maya: Next topic, the queue backlog from last week.']},
  {id:'d3',title:'#eng-release',src:'Slack',path:'Slack / #eng-release / thread, 3 Nov 2026',space:'eng',edited:'2026-11-03',paras:[
    'Maya Iyer: New release rhythm starting next week, after the last two Friday incidents.',
    'Maya Iyer: Deploys go out Tuesday and Thursday at 14:00 UTC. No Friday deploys, ever.',
    'Arjun Rao: What about hotfixes?',
    'Maya Iyer: Hotfixes any time, with a second reviewer.']},
  {id:'d4',title:'api/README.md',src:'GitHub',path:'acme-platform / api / README.md',space:'eng',edited:'2026-11-20',paras:[
    'API service. Run it locally with make dev. Tests run with make test.',
    'Rate limits. Each workspace may make 600 requests per minute. Requests over the limit receive a 429 with a Retry-After header.',
    'Authentication uses bearer tokens issued from the dashboard.']},
  {id:'d5',title:'API guide',src:'Notion',path:'Product / Docs / API guide',space:'product',edited:'2026-04-09',paras:[
    'This guide is for customers building on our API.',
    'Rate limiting: the API allows 300 requests per minute per workspace. Contact support if you need more.',
    'All timestamps are in UTC.']},
  {id:'d6',title:'Re: Acme renewal',src:'Gmail',path:'Gmail / label: Renewals',space:'sales',edited:'2026-11-28',paras:[
    'Hi Tom, good to speak yesterday.',
    'Confirming what we discussed: Acme renews on 1 March 2027 at $84,000 a year. I have approved a 10% discount on list price for this term.',
    'I will send the order form this week. Dev']},
  {id:'d7',title:'Acme QBR call',src:'Meeting',path:'Recorded 18 Nov 2026 · 55 min · transcript',space:'acme',edited:'2026-11-18',paras:[
    'Tom (Acme): We cannot roll out to the wider team without SSO. That is the blocker.',
    'Dev: Understood. You will have SSO by the end of February 2027. I will put that in writing after this call.',
    'Tom (Acme): Good. Then we plan the wider rollout for March.']},
  {id:'d8',title:'Pricing 2026.docx',src:'OneDrive',path:'OneDrive / Product / Pricing',space:'product',edited:'2026-01-15',paras:[
    'Pricing for 2026, agreed at the January offsite.',
    'The free plan is limited to 3 projects. Paid plans have no project limit.',
    'Annual billing gets two months free.']}
 ],
 connectors:[
  {id:'slack',name:'Slack',mono:'SL',reads:'Channels you pick, threads, shared files',on:true,n:412},
  {id:'gdrive',name:'Google Drive',mono:'GD',reads:'Docs, Sheets, Slides in chosen folders',on:true,n:286},
  {id:'onedrive',name:'OneDrive',mono:'OD',reads:'Word, Excel and PowerPoint files in chosen folders',on:false,n:54,adds:[]},
  {id:'notion',name:'Notion',mono:'NO',reads:'Pages and databases in chosen workspaces',on:true,n:198},
  {id:'github',name:'GitHub',mono:'GH',reads:'READMEs, docs, PR descriptions, ADRs',on:true,n:143},
  {id:'figma',name:'Figma',mono:'FG',reads:'Frame names, text layers, comments',on:false,n:37,
   adds:[{space:'product',owner:'lena',src:['Figma','Onboarding / v3'],text:'Onboarding v3 drops the phone-number step. Approved in Figma comments by Lena.',tags:'onboarding phone signup design'}]},
  {id:'jira',name:'Jira',mono:'JR',reads:'Epics, decisions in comments, release notes',on:false,n:88,
   adds:[{space:'eng',owner:'maya',src:['Jira','ENG-2104'],text:'Search is moving from Elasticsearch to Postgres full-text in Q1 2027.',tags:'search elasticsearch migration'}]},
  {id:'meet',name:'Meetings',mono:'MT',reads:'Calls recorded on your device. No bot joins.',on:true,n:64},
  {id:'gmail',name:'Gmail',mono:'GM',reads:'Threads with labels you choose',on:false,n:71,adds:[]},
  {id:'linear',name:'Linear',mono:'LN',reads:'Projects, cycles, decision comments',on:false,n:52,adds:[]},
  {id:'hubspot',name:'HubSpot',mono:'HS',reads:'Deals, notes, call summaries',on:false,n:45,adds:[]},
  {id:'teams',name:'Microsoft Teams',mono:'MS',reads:'Channels, meeting transcripts',on:false,n:0,adds:[]},
  {id:'whatsapp',name:'WhatsApp',mono:'WA',reads:'Groups you add Lean to, voice notes',on:false,n:23,adds:[]}
 ],
 steps:[
  {id:'n1',kind:'jira',app:'Jira',title:'Ship SSO for Acme by end of February 2027',detail:'Project ENG · Assignee Maya Iyer · Due 28 Feb 2027',from:'f12',conf:.94,why:'A commitment to a client, with a date, and no ticket exists for it.',done:'Created in Jira as ENG-2231'},
  {id:'n2',kind:'gmail',app:'Email',title:'Follow-up to Tom Reyes at Acme',body:'Hi Tom,\n\nConfirming what we agreed on the call: SSO will be live for Acme by the end of February 2027. I will send the test plan in January.\n\nDev',detail:'To tom.reyes@acme.example · from Dev Malhotra',from:'f12',conf:.88,why:'The promise was made out loud and has not been put in writing to the client.',done:'Saved to Gmail drafts'},
  {id:'n3',kind:'notion',app:'Notion',title:'Add “SSO for Acme” to the Q1 roadmap',detail:'Product / Roadmap / Q1 2027 · new row',from:'f12',conf:.81,why:'The roadmap page does not mention this commitment.',done:'Added to the Notion roadmap'},
  {id:'n4',kind:'slack',app:'Slack',title:'Tell Engineering: checkout v2 ships 19 January',detail:'Post to #eng-release · one fact, no file shared',from:'f6',conf:.77,why:'Engineering owns the release and this date has not been posted there.',done:'Posted to #eng-release'}
 ],
 suggestions:[
  {id:'s1',kind:'New team',text:'A group called “Growth” appeared in Slack with 4 members. Create a Growth space with the same members?',done:'Growth space created with 4 members.'},
  {id:'s2',kind:'Access',text:'Sam Okafor’s contract ended on 30 November. Remove Sam from Client · Acme?',done:'Sam removed. 0 facts orphaned.'},
  {id:'s3',kind:'Ownership',text:'Lena Fischer moved to Growth. Reassign 2 Product facts she owns to the new Product lead?',done:'2 facts queued for reassignment.'}
 ],
 sample:'Weekly sync with Acme, 8 Dec. We agreed the SSO beta opens to Acme on 15 January. Ingrid asked about pricing, nothing settled. Decided: status notes move from email to the shared Slack channel. Sam will own the migration checklist by Friday. The coffee machine is still broken. Acme’s new approver for copy is Tom Reyes.'
};
