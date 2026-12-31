// Public storefront addresses, regular Pacific hours. Approximate street coordinates, not entrances.
window.SHOPS = [
  {id:"b-laguna", name:"Beach Cities Scuba · Laguna",address:"925 N Coast Hwy, Laguna Beach, CA 92651",region:"OC",city:"Laguna Beach",lat:33.54726,lon:-117.79711,phone:"(949) 494-6965",url:"https://beachcitiesscuba.com/pages/store-locator",tags:["水肺","充气","租赁","维修","课程"],note:"也叫 Laguna Sea Sports。可查 Shaw’s Cove 潜店观察，取装备前先问最近一次下水时间。",hours:"每天 10:00–18:00",approx:true,checked:"2026-12-31"},
  {id:"lw-dana",name:"Lost Winds · Dana Point",address:"34135 Pacific Coast Hwy, Suite A, Dana Point, CA 92629",region:"OC",city:"Dana Point",lat:33.46643,lon:-117.70232,phone:"(949) 670-6029",url:"https://www.lostwinds.com/pages/locations",tags:["水肺","自由潜","鱼猎","充气","维修"],note:"提供气瓶充气和调节器保养。整套潜水装备租赁请联系 San Clemente 店。",hours:"每天 10:00–19:00",approx:true,checked:"2026-12-31"},
  {id:"s-dana",name:"Spear America · South OC",address:"34241 Pacific Coast Hwy, Suite 201, Dana Point, CA 92629",region:"OC",city:"Dana Point",lat:33.46659,lon:-117.69343,phone:"(949) 503-2248",url:"https://www.spearamerica.com/pages/store-locations",tags:["自由潜","鱼猎"],note:"自由潜与鱼猎装备专门店。在 201 室，试长脚蹼前可先问脚套尺码。",hours:"周一至五 10:00–19:00，周六 10:00–17:00，周日休息",approx:true,checked:"2026-12-31"},
  {id:"b-dana",name:"Beach Cities Scuba · Dana Point",address:"34283 Pacific Coast Hwy, Dana Point, CA 92629",region:"OC",city:"Dana Point",lat:33.46554,lon:-117.68966,phone:"(949) 443-3858",url:"https://beachcitiesscuba.com/pages/store-locator",tags:["水肺","充气","租赁","维修","课程"],note:"可使用连锁店的空气充填卡。如需早班船潜，先问能否提前一天取装备。",hours:"每天 10:00–18:00",approx:true,checked:"2026-12-31"},
  {id:"s-oc",name:"Spear America · Costa Mesa",address:"2950 Airway Ave, Ste A7, Costa Mesa, CA 92626",region:"OC",city:"Costa Mesa",lat:33.66911,lon:-117.87702,phone:"(949) 536-5336",url:"https://www.spearamerica.com/pages/store-locations",tags:["自由潜","鱼猎"],note:"靠近 Irvine 和 John Wayne 机场，导航请选 Costa Mesa 的 A7 单元。试潜水衣、面镜或脚蹼前，可电话核对这家分店的库存。",hours:"周一至五 10:00–19:00，周六 10:00–17:00，周日休息",approx:true,checked:"2026-12-31"},
  {id:"pco",name:"Pacific Coast Outfitters",address:"3033 Bristol St, Unit 115, Costa Mesa, CA 92626",region:"OC",city:"Costa Mesa",lat:33.68145,lon:-117.88574,phone:"(949) 476-8500",url:"https://diveandphoto.com/",tags:["水肺","维修","充气","课程"],note:"原 Dive and Photo。官网列出维修品牌及气瓶检测服务，二手装备送检前先报品牌和型号。",hours:"周一至五 10:00–18:00，周六 10:00–17:00，周日休息",approx:true,checked:"2026-12-31"},
  {id:"lw-san",name:"Lost Winds · San Clemente",address:"2411 S El Camino Real, San Clemente, CA 92672",region:"OC",city:"San Clemente",lat:33.41182,lon:-117.60079,phone:"(949) 303-0835",url:"https://www.lostwinds.com/pages/locations",tags:["水肺","自由潜","鱼猎","充气","维修","租赁"],note:"可租整套水肺和自由潜装备。提前问齐尺码、取还时间和押金要求。",hours:"每天 09:00–18:00",approx:true,checked:"2026-12-31"},
  {id:"b-hunt",name:"Beach Cities Scuba · Huntington",address:"19036 Brookhurst St, Huntington Beach, CA 92646",region:"OC",city:"Huntington Beach",lat:33.68634,lon:-117.95392,phone:"(714) 378-2611",url:"https://beachcitiesscuba.com/pages/store-locator",tags:["水肺","充气","租赁","维修","课程"],note:"橙县北侧的水肺服务点，周末关门较早。到店前核对气瓶和租赁装备的取还时间。",hours:"周一至五 10:00–18:00，周六 10:00–17:00，周日 10:00–16:00",approx:true,checked:"2026-12-31"},
  {id:"s-redondo",name:"Spear America · Redondo Beach",address:"2301 Artesia Blvd, Ste 2, Redondo Beach, CA 90278",region:"LA",city:"Redondo Beach",lat:33.87290,lon:-118.36986,phone:"(424) 422-7701",url:"https://www.spearamerica.com/pages/store-locations",tags:["自由潜","鱼猎"],note:"官网列作 South Bay 分店，工作日中午开门，周日也营业。可先问长脚蹼与鱼猎装备库存。",hours:"周一至五 12:00–18:00，周六、日 10:00–17:00",approx:true,checked:"2026-12-31"},
  {id:"pw-pedro",name:"Pacific Wilderness",address:"1719 S Pacific Ave, San Pedro, CA 90731",region:"LA",city:"San Pedro",lat:33.72858,lon:-118.28802,phone:"(310) 833-2422",url:"https://pacificwilderness.com/?page_id=468",rates:"https://pacificwilderness.com/?page_id=175",tags:["水肺","自由潜","充气","租赁","课程"],note:"普通气瓶含气首日日租 $10，适用于铝瓶 80、63、50 或钢瓶 72。高压钢瓶、混合气瓶和自带瓶充气另计，请先确认库存与报价。",hours:"周一至五 09:00–19:00，周六 09:00–18:00，周日 09:00–17:00",approx:true,checked:"2026-12-31"},
  {id:"hollywood",name:"Hollywood Divers",address:"3575 Cahuenga Blvd W, Suite 100, Los Angeles, CA 90068",region:"LA",city:"Los Angeles",lat:34.13393,lon:-118.35816,phone:"(323) 969-9666",url:"https://hollywooddivers.com/pages/about-us",rates:"https://hollywooddivers.com/pages/rentals",tags:["水肺","充气","租赁","维修","课程"],note:"提供二手水肺装备与水下摄影器材。租相机防水壳时可先报机身、镜头和拍摄日期。",hours:"周一至五 09:00–17:00，周六 10:00–17:00，周日 10:00–15:00",approx:true,checked:"2026-12-31"},
  {id:"eco-culver",name:"Eco Dive Center",address:"4027 Sepulveda Blvd, Culver City, CA 90230",region:"LA",city:"Culver City",lat:34.00832,lon:-118.41368,phone:"(310) 398-5759",url:"https://ecodivecenter.com/pages/contact-directions-hours.html",tags:["水肺","充气","租赁","维修","课程"],note:"有水肺培训、装备租赁和周末船潜。PADI 名录列有中文服务，预约时请确认当班人员。",hours:"周一至六 10:00–19:00，周日 10:00–17:00",approx:true,checked:"2026-12-31"},
  {id:"in2deep",name:"In2Deep Diving",address:"3103 Pico Blvd, Santa Monica, CA 90405",region:"LA",city:"Santa Monica",lat:34.02554,lon:-118.45806,phone:"(424) 744-8384",url:"https://www.shopin2deepdiving.com/",tags:["水肺","自由潜","充气","租赁","维修","课程"],note:"提供休闲与技术潜水课程、调节器保养和气瓶检查。特殊气体和水压测试请先确认交付时间。",hours:"周二至日 10:00–18:00，周一休息",approx:true,checked:"2026-12-31"}
];

// Regular hours in Pacific time. Sunday first. Prices are reference listings in USD.
// All translated pairs contain Chinese first. Parking leads never imply a reserved space.
(() => {
 const week=(weekday,sat=weekday,sun=sat)=>[sun,...Array(5).fill(weekday),sat];
 const padi='https://www.padi.com/dive-center/united-states-of-america-usa/';
 const local='https://www.loc8nearme.com/california/';
 const lw='https://www.lostwinds.com/';
 const hd='https://hollywooddivers.com/products/';
 const airCard={
   service:['空气充填卡页面标价 $75，有多个档位。另售高氧卡。请核对每张卡的次数和分店设备库存。','Air fill card listed at $75 with multiple tiers. Nitrox cards sold separately. Check the number of fills and local gear stock.'],
   links:[['空气卡','Air card','https://beachcitiesscuba.com/products/air-fill-cards'],['高氧卡','Nitrox card','https://beachcitiesscuba.com/collections/frontpage/products/enriched-air-fill-cards'],['连锁服务','Chain services',padi+'beach-cities-scuba/']]
 };
 const spear={
   week:week([10,19],[10,17],null),
   links:[['分店联系','Branch contacts','https://www.spearamerica.com/pages/customer-service']]
 };
 const street=['第三方目录列有路边及私人停车场。先问门店可用车位，潜水期间请另找停车点。','Local directory lists street and private lot parking. Confirm authorized spaces with the shop. Arrange separate parking for the dive.'];
 const locations={
   'b-laguna':{...airCard,week:week([10,18]),parking:['目录列有路边和私人车位。找市营车位可用 Laguna Beach 市停车应用查询最近的空位及付费选项。','Directory lists street and private parking. The city app shows nearby municipal spaces and payment options.'],
    parkURL:local+'laguna-beach/beach-cities-scuba-laguna-sea-sports/5077442/',
    links:[['市停车应用','City parking app','https://www.lagunabeachcity.net/live-here/parking-and-transportation/parking/mobile-parking-app'],['潜店海况','Dive report','https://beachcitiesscuba.com/pages/current-conditions'],...airCard.links]},
   'b-hunt':{...airCard,week:week([10,18],[10,17],[10,16]),parking:['未核实店前车位。搬运气瓶前，先问 Brookhurst St 哪个入口方便装卸。','Store parking unconfirmed. Ask which Brookhurst St entrance to use for cylinder loading.']},
   'b-dana':{...airCard,week:week([10,18]),parking:street,parkURL:local+'dana-point/beach-cities-scuba-center/5077433/'},
   'lw-dana':{week:week([10,19]),parking:['当地目录列有车库和路边车位，请向 A 室确认入口及限时。','A local directory lists garage and street parking. Ask Suite A about the entrance and time limits.'],parkURL:local+'dana-point/lost-winds-dive-shop/8342845/',
    service:['空气充填和调节器年保需询价。水肺日租套装 $120，取货地点是 San Clemente 分店。','Call for air fill and annual regulator service prices. The $120 one-day scuba package is collected in San Clemente.'],
    links:[['两店服务','Branch services',lw+'pages/about-us'],['异店取货','Pickup location',lw+'products/scuba-diving-gear-package-rental']]},
   'lw-san':{week:week([9,18]),parking:['店前停车未核实。租整套装备时，可先请店员指引短时装卸点。','Store parking unconfirmed. Ask for a short loading stop when collecting a full kit.'],
    service:['水肺套装 $120/天，含气瓶、调节器及潜水衣。自由潜套装 $100/天。单日租赁次日 16:00 前归还。','Scuba kit $120/day including a full tank, regulator and wetsuit. Freediving kit $100/day. One-day rentals are due back by 16:00 the following day.'],
    links:[['水肺日租','Scuba rental',lw+'products/scuba-diving-gear-package-rental'],['自由潜日租','Freedive rental',lw+'products/freedive-rental-package'],['门店服务','Services',lw+'pages/about-us']]},
   's-dana':{...spear,parking:['同楼其他商户的目录提到车库。到 201 室前，请向本店核对客户车位和收费。','A listing for another tenant mentions a garage. Check customer parking and rates with Suite 201.'],parkURL:'https://salonatopia.com/salons/hair-salons/sol-mane-salon',
    service:['携带常用潜水袜试脚套。官网支持电话询货和下单。尚未核实充气、租赁。','Bring your usual dive socks to try foot pockets. Call to check stock or order. Fills and rentals unconfirmed.']},
   's-oc':{...spear,parking:['OC Spearos 在这里的停车场办过活动。平日客户停车范围请看 A7 单元现场标牌。','OC Spearos has used the store lot for an event. Confirm which spaces are for A7 customers on your visit.'],parkURL:'https://www.ocspearos.org/front-page/2026-oc-classic-aug-29th/',
    service:['试面镜或潜水衣前，可电话报型号与尺码，核对 A7 现货。未核实充气、租赁。','Call with model and size before a mask or suit fitting at A7. Fills and rentals unconfirmed.']},
   's-redondo':{...spear,week:week([12,18],[10,17]),parking:['当地目录列有私人停车场。确认 2 号铺客户车位，不要占用其他店铺的保留位。','Directory lists a private lot. Confirm spaces assigned to Suite 2 and avoid reserved stalls.'],parkURL:local+'torrance/spear-america-south-bay-spearfishing/5077370/',
    service:['周末可到店试装备。工作日中午才开门，上午下水请提前备货。未核实充气、租赁。','Weekend fittings are possible. Weekdays start at noon, so plan ahead for a morning dive. Fills and rentals unconfirmed.']},
   pco:{week:week([10,18],[10,17],null),parking:['物业资料列出共用停车场，找 115 单元。到店后请核对保留车位和限时。','The property brochure shows shared parking. Look for Unit 115 and check stall restrictions and time limits.'],parkURL:'https://images1.showcase.com/d2/VvTDYMRNB7cGvPr5bs2ccLIca1cqBQ73LhkMWMgQGvc/document.pdf#page=2',
    service:['可咨询浮力背心、调节器、电脑表与气瓶保养。送修前请报品牌和型号，确认零件、工费和交期。','Service includes BCDs, regulators, computers and cylinders. Quote the make and model to check parts, labor and turnaround.'],links:[['店方服务','Shop services','https://diveandphoto.com/']]},
   'pw-pedro':{week:week([9,19],[9,18],[9,17]),parking:street,parkURL:local+'san-pedro/pacific-wilderness-inc/5076548/',
    service:['首日水肺套装 $50，自由潜套装 $40。16:00 前取件按 24 小时计，16:00 后按 36 小时计。取件时核对到期时间。','First day scuba package $50, freedive package $40. Pickup before 16:00 allows 24 hours and after 16:00 allows 36. Confirm the return deadline at pickup.'],
    links:[['租赁价与条款','Rental terms','https://pacificwilderness.com/?page_id=175'],['2025 充气价目表','2025 fill sheet','https://pacificwilderness.com/wp/wp-content/uploads/Fill-Prices-2025.pdf']]},
   hollywood:{week:week([9,17],[10,17],[10,15]),parking:['同址 Centrum Building 车库，ParkMobile 列价 $5/小时起，实际价随时段变化。未核实店内抵扣。','Centrum Building garage at the same address. ParkMobile lists rates from $5/hour. Check your time slot. Shop validation unconfirmed.'],parkURL:'https://www.parkmobile.io/parking/locations/ca/los-angeles-parking/parking-lot/the-centrum-building-garage',
    service:['空气充填 $10，高氧 $18。首日含气瓶租赁 $20，水肺套装 $65。租瓶需出示水肺认证。','Air fill $10, Nitrox $18. One-day full tank rental $20 or scuba package $65. Bring proof of scuba certification for tank rental.'],
    links:[['空气','Air',hd+'air-fill'],['高氧','Nitrox',hd+'nitrox-fill'],['气瓶','Tank',hd+'hd-tank-with-air-rental'],['套装','Package',hd+'hd-scuba-gearpak-rental']]},
   'eco-culver':{week:week([10,19],[10,19],[10,17]),parking:street,parkURL:local+'culver-city/eco-dive-center/5077966/',
    service:['空气充填 $7，空气瓶日租 $15。水肺套装 $65/天或周末特价 $95，需出示水肺证及信用卡预授权。周末套装周四或周五取，周一洗净归还。','Air fill $7, air tank rental $15/day. Scuba kit $65/day or $95 for the weekend. Certification and a credit card hold required. Weekend pickup Thu or Fri, return clean on Mon.'],
    links:[['充气与租赁','Fills & rentals','https://divecenter.com/rentals-repairs-fill-station/'],['PADI 名录','PADI',padi+'eco-dive-center/']]},
   in2deep:{week:[ [10,18],null,...Array(5).fill([10,18]) ],parking:['PADI 名录列有停车设施。请向店员确认车位入口和停放时限。','PADI lists parking. Ask the shop for access and time restrictions.'],parkURL:padi+'in-2-deep-inc/',
    service:['有空气、高氧及技术潜水气体混配。可安排气瓶水压检测。费用和周转时间请询店。','Air, Nitrox and technical gas blending available. The shop arranges hydrostatic testing. Call for current prices and turnaround.'],
    links:[['维修与气体','Service & gases','https://www.shopin2deepdiving.com/about-1'],['PADI 名录','PADI',padi+'in-2-deep-inc/']]}
 };
 for(const s of window.SHOPS){s.visit=locations[s.id];if(['b-laguna','b-hunt','b-dana','hollywood','eco-culver','in2deep'].includes(s.id))s.tags.push('Nitrox')}
})();
