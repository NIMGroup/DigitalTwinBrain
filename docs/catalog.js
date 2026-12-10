/* Public reference data and explicitly identified educational dynamics. See data/provenance.json. */
(function(root){'use strict';
const regions=[
 ['L-PFC','左前额叶',[-.63,.48,.87],'认知控制','frontal'],['R-PFC','右前额叶',[.63,.48,.87],'认知控制','frontal'],
 ['L-M1','左中央前回',[-.72,.79,.1],'运动输出','motor'],['R-M1','右中央前回',[.72,.79,.1],'运动输出','motor'],
 ['L-S1','左躯体感觉皮层',[-.77,.67,-.22],'感觉整合','motor'],['R-S1','右躯体感觉皮层',[.77,.67,-.22],'感觉整合','motor'],
 ['L-PPC','左后顶叶',[-.69,.48,-.72],'空间与注意','parietal'],['R-PPC','右后顶叶',[.69,.48,-.72],'空间与注意','parietal'],
 ['L-STG','左上颞回',[-.86,-.13,.15],'听觉与语言','temporal'],['R-STG','右上颞回',[.86,-.13,.15],'听觉与语言','temporal'],
 ['L-V1','左距状沟皮层',[-.46,.12,-1.13],'视觉处理','occipital'],['R-V1','右距状沟皮层',[.46,.12,-1.13],'视觉处理','occipital'],
 ['L-HPC','左海马',[-.44,-.4,.01],'记忆环路','limbic'],['R-HPC','右海马',[.44,-.4,.01],'记忆环路','limbic'],
 ['L-THAL','左丘脑',[-.22,-.12,.02],'信息中继','subcortical'],['R-THAL','右丘脑',[.22,-.12,.02],'信息中继','subcortical'],
 ['PCC','后扣带皮层',[-.07,.41,-.59],'默认模式网络','limbic'],['ACC','前扣带皮层',[.07,.48,.6],'认知与情感','limbic'],
 ['L-CBL','左小脑',[-.44,-.77,-.79],'感觉运动协调','cerebellum'],['R-CBL','右小脑',[.44,-.77,-.79],'感觉运动协调','cerebellum'],
 ['L-BS','脑干左侧示意',[-.12,-1.07,-.18],'下行通路','brainstem'],['R-BS','脑干右侧示意',[.12,-1.07,-.18],'下行通路','brainstem'],
 ['L-OFC','左眶额皮层',[-.49,-.29,.98],'价值与决策','frontal'],['R-OFC','右眶额皮层',[.49,-.29,.98],'价值与决策','frontal']
].map((r,id)=>({id,code:r[0],name:r[1],pos:r[2],role:r[3],group:r[4]}));
const tracts=[
 {id:'CC',name:'胼胝体',en:'Corpus callosum',color:'#f4bc72',group:'连合纤维',route:'跨半球皮层连接',edges:[[0,1],[2,3],[4,5],[6,7],[8,9],[10,11],[22,23]],description:'连接左右大脑半球的同源及非同源皮层区域。演示显示跨中线的扇形纤维。'},
 {id:'CST',name:'皮质脊髓束',en:'Corticospinal tract',color:'#71b6ff',group:'投射纤维',route:'运动皮层 · 脑干下行',edges:[[2,20],[3,21]],description:'从运动相关皮层向脑干、脊髓下行。演示突出纵向汇聚与运动通路。'},
 {id:'AF',name:'弓状束',en:'Arcuate fasciculus',color:'#c298ff',group:'联络纤维',route:'额叶 · 颞叶',edges:[[0,8],[1,9]],description:'额颞区域之间的弧形长程联络通路。可观察其沿外侧脑表面的弧线。'},
 {id:'CG',name:'扣带束',en:'Cingulum',color:'#ed82a5',group:'联络纤维',route:'扣带皮层 · 内侧颞叶',edges:[[17,16],[16,12],[16,13]],description:'沿扣带回及内侧颞叶走行的联络通路，参与边缘系统的跨区联系。'},
 {id:'IFOF',name:'额枕下束',en:'Inferior fronto-occipital fasciculus',color:'#5ee0b7',group:'联络纤维',route:'额叶 · 枕叶',edges:[[22,10],[23,11]],description:'连接额叶与后部枕颞区域的长程通路。演示显示腹侧的前后向走行。'},
 {id:'ILF',name:'下纵束',en:'Inferior longitudinal fasciculus',color:'#e1d476',group:'联络纤维',route:'颞叶 · 枕叶',edges:[[8,10],[9,11]],description:'联系枕叶与颞叶的腹侧纵向联络通路。'},
 {id:'SLF',name:'上纵束',en:'Superior longitudinal fasciculus',color:'#67dded',group:'联络纤维',route:'额叶 · 顶叶',edges:[[0,6],[1,7],[2,6],[3,7]],description:'额顶区域之间的上方长程联络通路；显示 HCP842 中归为 SLF 的标准图谱轨迹。'},
 {id:'UF',name:'钩束',en:'Uncinate fasciculus',color:'#f49b72',group:'联络纤维',route:'眶额皮层 · 前颞叶',edges:[[22,8],[23,9]],description:'连接眶额与前颞区域的钩形通路。可通过单束聚焦观察其弯曲走行。'},
 {id:'OR',name:'视辐射',en:'Optic radiation',color:'#a8db91',group:'投射纤维',route:'丘脑视觉中继 · 枕叶',edges:[[14,10],[15,11]],description:'从丘脑外侧膝状体附近向视觉皮层投射。实际走行取自 HCP842 标准空间轨迹子集。'},
 {id:'FPT',name:'额桥束',en:'Frontopontine tract',color:'#b5b0ff',group:'投射纤维',route:'额叶 · 脑桥',edges:[[0,20],[1,21]],description:'额叶至脑桥的投射通路，显示 HCP842 的 FPT_L 与 FPT_R 实际轨迹。'}
];
const modalities=[
 {id:'t1',name:'T1w 结构 MRI',sub:'皮层形态与组织界面',color:'#83dace',symbol:'brain',detail:'已接入 MNI152 2009 真实参考表面和 ICBM2009a T1 模板。表面经网格简化；这是群体参考解剖，不代表当前合成个体的 MRI。'},
 {id:'t2',name:'T2w 结构 MRI',sub:'另一种组织对比',color:'#adc6eb',symbol:'scan',detail:'已接入与 T1 同空间的 ICBM2009a T2 模板。下方三视图可联动定位与 T1/T2 擦拭对照；2 mm、8 bit 仅用于显示。'},
 {id:'dwi',name:'dMRI / 纤维连接',sub:'结构连接与传导路径',color:'#d8b77f',symbol:'tract',detail:'HCP842 / DIPY 纤维束图谱，ICBM2009a RAS+ mm。显示真实图谱轨迹的固定子集，不生成镜像或随机路径。沿束显示几何量，不伪造 FA / MD。'},
 {id:'fmri',name:'fMRI 网络概念',sub:'合成状态 · 未接实测 BOLD',color:'#ed986f',symbol:'pulse',detail:'热区是教学振荡器状态，未执行血流动力学前向模型，不是实测 BOLD 信号。功能矩阵由合成神经状态的滑动窗口相关性计算。'},
 {id:'eeg',name:'EEG / MEG 概念',sub:'合成观测 · 传感器位置示意',color:'#85b7f3',symbol:'signal',detail:'当前使用合成快速振荡展示状态同化；传感器位置为示意，未求解个体头模型或 lead field。显示曲线不代表实测 EEG / MEG 电压。'},
 {id:'pet',name:'PET 受体图谱',sub:'公开群体参考 · 3 类受体',color:'#d398dc',symbol:'molecule',detail:'Hansen 等公开 PET 群体图谱：5-HT2A、GABA-A 与 D1。选择不同示踪剂查看真实空间分布；各图独立归一化，不代表同一人的受体浓度。'}
];
const omics=[
 {id:'genome',name:'基因组',en:'GENOMICS',sub:'未接入 · 不生成替代数值',color:'#93b8fa',parameter:'区域频率异质性',description:'尚未接入个体基因型或遗传变异数据。该层保留构成说明，不显示模拟的遗传测量，也不参与模型参数约束。'},
 {id:'epigenome',name:'表观组',en:'EPIGENOMICS',sub:'未接入 · 不生成替代数值',color:'#cf9df2',parameter:'局部兴奋性',description:'尚未接入 DNA 甲基化、染色质可及性等实测数据。表观组与基因表达不同，当前仅展示概念位置，不推算个体调控状态。'},
 {id:'transcriptome',name:'脑区转录表达',en:'TRANSCRIPTOMICS',sub:'AHBA · HTR2A · 6 供体',color:'#6de2bd',parameter:'区域频率梯度',description:'Allen Human Brain Atlas 的 HTR2A 探针 1028606，3702 个离散微阵列测量、6 位供体。下方可筛选供体并检查组织表达。未将离散采样插值成连续全脑场；不是单细胞空间转录组。'},
 {id:'proteome',name:'分子受体图谱',en:'PROTEOMICS',sub:'PET · 5-HT2A / GABA-A / D1',color:'#efbd7d',parameter:'兴奋 / 抑制约束',description:'已接入 3 类真实 PET 受体可用性群体图谱，并按 MNI 坐标采样至表面。PET 受体图谱不是完整蛋白组；示踪剂数值不能跨图直接比较。模型中的增益映射是可调教学假设。'},
 {id:'metabolome',name:'代谢组',en:'METABOLOMICS',sub:'未接入 · 不生成替代数值',color:'#e68daa',parameter:'振荡幅度约束',description:'尚未接入代谢组学或 MRS 数据。结构 MRI、受体 PET 与代谢组不能互相替代；此层不提供虚构的代谢测量。'}
];
const scales=[
 {id:0,name:'分子',en:'MOLECULAR',unit:'Å · 独立结构坐标',title:'5-HT2A：真实受体结构',copy:'RCSB PDB 6A93，链 A 的 Cα 主链；与利培酮复合的工程化晶体结构，包含融合片段。显示结构，不进行分子动力学计算。'},
 {id:1,name:'细胞',en:'CELLULAR',unit:'μm · 独立细胞坐标',title:'一个真实的人类神经元',copy:'Allen Cell Types 人类标本 488386504，SWC 形态重建。分支与胞体来自实测重建，光脉冲是演示动画；与全脑模板不是同一位供体。'},
 {id:2,name:'微回路',en:'MICROCIRCUIT',unit:'μm – mm',title:'微回路：机制示意',copy:'兴奋与抑制节点构成的概念网络。尚未接入实测人类微连接组；不把程序生成的连线称为真实突触。'},
 {id:3,name:'脑区',en:'REGIONAL',unit:'mm – cm',title:'脑区耦合，涌现网络状态',copy:'24 个教学动力学节点；22 个位置取自 AAL 解剖区质心，2 个为脑干通路标记。节点间边权是模型设定，不能视为实测个体连接矩阵。'},
 {id:4,name:'全脑',en:'WHOLE BRAIN',unit:'cm',title:'个体化数字孪生脑',copy:'MNI 解剖、HCP842 纤维束与群体 PET 参考图谱提供空间底座。动力学与连续观测保持明确的合成标识；尚未接入个体纵向数据。'}
];
const sources=[
 {title:'The Virtual Brain on EBRAINS',year:'研究基础设施',url:'https://ebrains.eu/data-tools-services/tools/the-virtual-brain',tag:'多模态 · 跨尺度',text:'个体化脑网络、结构与功能处理流程，以及全脑与脉冲网络的跨尺度联合模拟。'},
 {title:'Virtual Brain Twin',year:'2024–2027 项目',url:'https://ebrains.eu/impact/projects/virtual-brain-twin',tag:'分子至个体 · 个体化',text:'将微回路、数学模型和个体信息连接起来，研究精神疾病的个体化脑孪生。'},
 {title:'Simulation and assimilation of the digital human brain',year:'Nature Computational Science · 2024',url:'https://doi.org/10.1038/s43588-024-00731-3',tag:'仿真 · 数据同化',text:'将个体 MRI 与生物学约束用于大规模脉冲网络模拟，并通过参数推断连接观测与模型。'},
 {title:'A computational approach to evaluate how molecular mechanisms impact large-scale brain activity',year:'Nature Computational Science · 2025',url:'https://doi.org/10.1038/s43588-025-00796-8',tag:'分子机制 · 全脑动力学',text:'以包含细胞与分子属性的平均场模型，研究局部生物学机制如何影响全脑活动。'},
 {title:'Virtual brain twins for stimulation in epilepsy',year:'Nature Computational Science · 2025',url:'https://doi.org/10.1038/s43588-025-00841-6',tag:'多模态约束 · 虚拟刺激',text:'研究个体化脑模型、多种电生理记录与虚拟刺激的结合，以支持模型反演及干预研究。'},
 {title:'TractSeg · 官方纤维束定义',year:'MIC-DKFZ · 开源项目',url:'https://github.com/MIC-DKFZ/TractSeg',tag:'具名纤维束 · 沿束分析',text:'提供纤维束自动分割的方法背景。当前轨迹来自 HCP842 / DIPY 的公开图谱；本应用没有运行 TractSeg。'}
];
function feature(omicIndex,regionIndex){
 const A=root.DTBAtlas;if(omicIndex===3&&A?.anatomy)return A.anatomy.receptors[A.receptor||0].regional[regionIndex]??.5;
 // Unconnected omics and discrete AHBA samples do not masquerade as continuous measured fields.
 return .5;
}
sources.push(
 {title:'Virtual Brain Inference (VBI)',year:'eLife · 2025',url:'https://doi.org/10.7554/eLife.106194',tag:'概率反演 · 不确定性',text:'研究通过贝叶斯推断反演全脑模型参数。新增离散网格后验与留出检验教学实验；没有调用 VBI 或训练 SBI 网络。'},
 {title:'Biophysical brain twins map the phenotype–expotype architecture of ageing and dementia',year:'Nature Biomedical Engineering · 2026-11-23',url:'https://doi.org/10.1038/s41551-026-01823-3',tag:'群体尺度 · 表型与暴露组',text:'研究将个体全脑动力学与表型、环境暴露联系起来，提示群体外部验证与机制解释的重要性。当前页面提供研究解读，未接入该研究队列。'},
 {title:'Mapping neurotransmitter systems to the structural and functional organization of the human neocortex',year:'Nature Neuroscience · 2022',url:'https://doi.org/10.1038/s41593-022-01186-3',tag:'已载入 · PET 受体图谱',text:'本应用载入 5-HT2A、GABA-A、D1 三个公开群体参考图谱；各图独立归一化显示。'}
);
root.DTBData={regions,tracts,modalities,omics,scales,sources,feature};
})(typeof window!=='undefined'?window:globalThis);
