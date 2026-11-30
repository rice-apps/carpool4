export type Contributors = { group: string; names: readonly string[] };

export const TEAM: readonly {
  name: string;
  role: string;
  college: string;
}[] = [
  { name: "Andrew Chu", role: "Tech Lead", college: "McMurtry" },
  { name: "Calvin Wong", role: "Tech Lead", college: "Lovett" },
  { name: "Olivia Zhao", role: "Product Manager", college: "Wiess" },
  { name: "Claire Li", role: "Developer", college: "Duncan" },
  { name: "Dara Odukoya", role: "Developer", college: "Brown" },
  { name: "Eason Tang", role: "Developer", college: "Jones" },
  { name: "Ella Wang", role: "Developer", college: "Chao" },
  { name: "Emily Zheng", role: "Developer", college: "Brown" },
  { name: "Joya Roy", role: "Developer", college: "McMurtry" },
  { name: "Katherine Han", role: "Developer", college: "Lovett" },
  { name: "Liya Ferede", role: "Developer", college: "Duncan" },
  { name: "Marianna Argeiti", role: "Developer", college: "Jones" },
  { name: "Megan Cung", role: "Developer", college: "Brown" },
  { name: "Melody Cui", role: "Developer", college: "Duncan" },
  { name: "Michael Wang", role: "Developer", college: "Wiess" },
  { name: "Yiyi Sun", role: "Developer", college: "Chao" },
  { name: "Zimo Wang", role: "Developer", college: "Sid Richardson" },
  { name: "Ameenat Adisa", role: "Designer", college: "Duncan" },
];

export const PAST: readonly Contributors[] = [
  {
    group: "Carpool v3",
    names: [
      "Shreya Nidadavolu",
      "William Yao",
      "Henry Qin",
      "Audrey Kim",
      "Alexis Nicolas",
      "Anya Gu",
      "Kai Hung",
      "Mitchell Osborn",
      "Shreyas Minocha",
      "Katherine Chui",
      "Jessica Huang",
    ],
  },
  {
    group: "Carpool v2",
    names: [
      "Winnie Li",
      "Will Mundy",
      "Guancong Jia",
      "Shryans Goyal",
      "Helena Hu",
      "Cloris Cai",
    ],
  },
  {
    group: "Carpool v1",
    names: [
      "Diksha Gupta",
      "Myra Ramdenbourg",
      "Katherine Ngo",
      "Angela Hwang",
      "Emmett Bertram",
      "Gerald Wang",
      "Josie Garza",
      "Lingyin Wu",
    ],
  },
  {
    group: "Open Source Accelerator (OSA) Carpool Team",
    names: ["Shourya Munjal", "Zachary Katz", "Freda Zhang"],
  },
];
