// KelpDive editorial ratings describe relative approach and site demands, not today's conditions.
// steps refers only to the named approach. A ramp does not establish accessible beach or water access.
const KD_COVES = (() => {
 const city=id=>'https://www.lagunabeachcity.net/Home/Components/FacilityDirectory/FacilityDirectory/'+id+'/319';
 const access=id=>'https://api.coastal.ca.gov/access/v1/locations/id/'+id;
 const tidepools='https://lagunaoceanfoundation.org/tidepool-locations/';
 return {
  shaws:{
   zone:['岩岬之间的小海湾，岩缝多，南端有贻贝床。','A pocket beach between rocky points, with deep crevices and mussel beds to the south.'],
   entry:['Fairview St 正对 Cliff Dr 的公共楼梯，回程需背装备上楼。','Beach stairs on Cliff Dr opposite Fairview St. Allow for the climb back with gear.'],
   exposure:['岩岬旁可形成离岸流。浪大时切勿绕北岬前往 Crescent Bay。','Rips can form at the rocky points. Avoid rounding the north point to Crescent Bay in high surf.'],
   steps:true,demand:'limited',urls:[city(32),tidepools,access(1308)]
  },
  divers:{
   zone:['陡沙滩南接 Picnic Beach，北端有岩岬。','Steep beach adjoining Picnic Beach to the south, with a rocky point to the north.'],
   entry:['从 Heisler Park 旁的 Cliff Dr 沿步道和楼梯下到海滩。','Take the path and stairs from Cliff Dr by Heisler Park.'],
   exposure:['常有岸边拍浪。大浪时整座海湾都可能形成向南拉动的离岸流，远离北岬礁石。','Expect shorebreak. Heavy surf can turn the whole cove into a south-pulling rip. Keep clear of the north rocks.'],
   steps:true,demand:'moderate',urls:[city(57),'https://www.visitlagunabeach.com/directory/divers-cove']
  },
  crescent:{
   zone:['弧形沙滩两端是岩礁。北岬外的 Seal Rock 是海洋哺乳动物休息区。','Sandy bay with rocky ends. Marine mammals rest on Seal Rock off the north point.'],
   entry:['Cliff Dr 与 Circle Way 路口有下滩坡道。','A ramp leads down from Cliff Dr at Circle Way.'],
   exposure:['岸边拍浪强，可能同时出现多股离岸流。请与 Seal Rock 上的动物保持距离。','Strong shorebreak and multiple rips are possible. Give wildlife on Seal Rock space.'],
   steps:false,demand:'moderate',urls:[city(30),access(1306)]
  },
  woods:{
   zone:['紧凑的岩湾，退潮后可见潮池，附近还有 Lovers’ Cove。','Small rocky cove with tide pools at low water and neighboring Lovers’ Cove.'],
   entry:['Diamond St 尽头有下滩楼梯，留意返程体力。','Stairs descend at the end of Diamond St. Allow for the return climb.'],
   exposure:['注意离岸流。涨潮或有浪时北侧礁石危险，先向救生员核实出入路线。','Watch for rips. Surf and high water expose the north rocks to breaking waves. Check access with lifeguards.'],
   steps:true,demand:'advanced',urls:[city(94),access(1318),tidepools]
  },
  'catalog-104':{
   zone:['潜友记录的外海岩礁，离岸距离远，礁区坐标未核实。','Divers describe a distant offshore rock pile. Reef coordinates remain unverified.'],
   entry:['地图仅标示 Crescent Bay 岸边参考点，Cliff Dr 与 Circle Way 路口有坡道。','The pin marks only the Crescent Bay shore reference by the ramp at Cliff Dr and Circle Way.'],
   exposure:['潜友记录涉及长距离水下推进器行程。湾内预报无法反映礁区水流或返程条件。','Divers report long underwater scooter transits. Bay forecasts cannot resolve reef currents or the return trip.'],
   steps:false,demand:'advanced',urls:['https://www.youtube.com/watch?v=Uw0eIjazx7Q','https://www.youtube.com/watch?v=h5D7DxuU4Aw',access(1306)]
  },
  crystal:{
   zone:['以 Pelican Point 为参考，海崖下是岩质潮间带和潮池。','Pelican Point sector. Rocky intertidal pools sit below the bluff.'],
   entry:['Pelican Point 入口右转至 P-2，沿木栈道接下崖小径。','Turn right at the Pelican Point entrance for P-2. Follow the boardwalk to the trail down the bluff.'],
   exposure:['潮水会淹没低处岩面。岩石湿滑，藤壶和贻贝边缘锋利，返程前复核潮位。','Rising water covers low rocks. Slippery surfaces and sharp shells complicate footing. Recheck the tide for the return.'],
   steps:null,demand:'moderate',urls:['https://www.crystalcovestatepark.org/faq-tidepool/',access(1298)]
  },
  salt:{
   zone:['近岸小礁盘形成左向破浪，沙滩和潮池相邻。','An offshore reef shapes left-breaking waves beside a sandy beach and tide pools.'],
   entry:['从 Ritz Carlton Dr 县属停车场走陡坡下滩，返程需负重上坡。','A steep paved path descends from the county lot on Ritz Carlton Dr. Plan for an uphill gear carry.'],
   exposure:['礁盘附近常有冲浪者。先确认当日分区和浪线，避开冲浪路线。','The reef attracts surfers. Check posted zones and watch the breaking waves before choosing an approach clear of boards.'],
   steps:false,demand:'moderate',urls:['https://parks.oc.gov/beaches/salt-creek-beach','https://www.theswimguide.org/beach/1551/']
  },
  doheny:{
   zone:['北段是日间冲浪区，San Juan Creek 在公园内入海。','The day-use surf beach is at the north end. San Juan Creek meets the ocean in the park.'],
   entry:['从 Del Obispo 与 Dana Harbor Dr 附近的公园入口前往北段日用区。','Use the park entrance near Del Obispo and Dana Harbor Dr for the north day-use area.'],
   exposure:['雨中及雨后关注溪口径流，避开排水影响的水域，核对橙县水质公告。','Watch for creek runoff during and after rain. Avoid discharge-affected water and check county notices.'],
   steps:null,demand:'limited',urls:['https://www.parks.ca.gov/AccessibleFeatures/Details/645','https://www.parks.ca.gov/pages/21299/files/dohenynewsletter1_bw.pdf','https://ocbeachinfo.com/rain/']
  },
  thalia:{
   zone:['大片浅礁之间有一条沙槽，位于救生塔北侧。','A sand channel cuts through the rock reef just north of the lifeguard tower.'],
   entry:['Thalia St 尽头楼梯下滩，按现场旗位确认南端冲浪区。','Take the stairs at the end of Thalia St. Check the surf flag for the south-end surf zone.'],
   exposure:['涌浪大时，沙槽内可出现延伸至外海的强离岸流。','Large surf can drive a powerful rip through the channel and well beyond the breakers.'],
   steps:true,demand:'advanced',urls:[city(69),access(1316)]
  },
  sanc:{
   zone:['码头北侧是沙底滩浪，浪峰位置会变化。','Sand-bottom beachbreak with shifting peaks on the north side of the pier.'],
   entry:['以码头主救生塔为地标，向救生员确认当天冲浪分区。','Use the main lifeguard tower on the pier as a landmark and ask about current surf zones.'],
   exposure:['南向涌浪可在北侧形成朝栈桥方向破碎的浪，留意离岸流和桥桩。','South swell can produce rides toward the pier on the north side. Watch for rips and pilings.'],
   steps:null,demand:'moderate',urls:['https://www.sanclemente.gov/302/Marine-Safety','https://www.surfline.com/surf-report/san-clemente-pier-northside/5cc8b55739a02e0001ac69f8/spot-guide']
  },
  hbpier:{
   zone:['市区码头北侧是沙底浪点，浪峰靠近桥桩。','Sand-bottom break with peaks close to the north side of the city pier.'],
   entry:['以 Main St 与 PCH 交会处的市区码头为地标。','Look for the city pier where Main St meets Pacific Coast Highway.'],
   exposure:['南向或西北向大涌浪叠加强流时，划水难度增加，注意与桥桩的距离。','Strong south or northwest swell combined with current can make paddling difficult. Allow space from pilings.'],
   steps:null,demand:'advanced',urls:['https://www.surfcityusa.com/things-to-do/attractions/huntington-beach-pier/','https://www.surfline.com/surf-report/huntington-beach-pier-northside/5842041f4e65fad6a7708827/spot-guide']
  },
  hbstate:{
   zone:['州立沙滩南端靠近 Santa Ana River 导流堤，近岸有沙洲。','Nearshore sandbars extend away from the Santa Ana River jetties at the south end.'],
   entry:['从 Beach Blvd 以南的州立海滩日用区进入，记下附近救生塔。','Use the state beach day-use area south of Beach Blvd. Note the nearest lifeguard tower.'],
   exposure:['春夏沙洲位置变化大，破浪带和强离岸流的位置也会改变。','Sandbars shift markedly in spring and summer. Breaking waves and strong rips can change location.'],
   steps:null,demand:'moderate',urls:['https://www.parks.ca.gov/?page_id=643']
  },
  newportpier:{
   zone:['Blackies 沙洲浪点位于 Newport Pier 和 28th St 石堤之间。','Blackies breaks over sandbars between Newport Pier and the 28th St jetty.'],
   entry:['以 Newport Pier 为地标，沿沙滩朝 28th St 方向查看浪线。','From Newport Pier, check the surf along the beach toward 28th St.'],
   exposure:['注意沙洲旁的离岸流、桥桩和石堤，向救生员核实当天情况。','Watch for rips near the bars, pier pilings and the jetty. Ask lifeguards about current conditions.'],
   steps:null,demand:'moderate',urls:['https://newportbeachca.gov/government/departments/fire-department/marine-operations-division/safety','https://www.surfline.com/surf-report/blackies/584204204e65fad6a7709115/spot-guide']
  }
 };
})();
