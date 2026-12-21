import { Platform, StyleSheet, View } from 'react-native';
import type { OnboardingVariant } from './OnboardingSkeleton';
const Block = ({ width = '100%', height = 16, round = 8 }: { width?: number | `${number}%`; height?: number; round?: number }) => <View style={{width, height, borderRadius: round, backgroundColor: '#EBDCCD'}} />;
const Heading = () => <View style={{gap:12,marginTop:22,width:'100%'}}><Block width="80%" height={30}/><Block width="62%" height={30}/></View>;
const Field = () => <View style={s.field}><Block width="65%" height={20}/><Block height={48} round={18}/><Block width="82%" height={14}/></View>;
const Footer = ({ two = false }: { two?: boolean }) => <View style={s.footer}><Block height={54} round={16}/>{two && <Block height={54} round={16}/>}</View>;
export function OnboardingShape({ variant }: { variant: OnboardingVariant }) {
  if (variant === 'start') return <View style={s.start}><Block width="74%" height={100} round={20}/><View style={{gap:14,alignItems:'center',width:'100%',marginTop:24}}><Block width="68%" height={30}/><Block width="65%" height={30}/></View><View style={{width:'90%',marginTop:20}}><Block height={230} round={30}/></View><View style={{width:'100%',marginTop:39,gap:16}}><Block height={60} round={22}/><Block width="90%" height={20}/></View></View>;
  if (variant === 'invite-connected') return <View style={[s.page,{alignItems:'center'}]}><Heading/><View style={{marginTop:16,width:175}}><Block height={110} round={24}/></View><View style={{marginTop:16,width:'85%'}}><Block height={198} round={22}/></View><View style={[s.field,{width:'100%'}]}><Block width="60%"/><Block height={24}/><Block width="76%" height={24}/></View><Footer/></View>;
  return <View style={s.page}>
    <View style={s.header}><Block width="43%"/><Block width={48}/></View>
    {['setup','invite-nickname','invite-send','invite-preview'].includes(variant) && <View style={s.progress}><View style={{flex:1}}><Block height={4}/></View><View style={{flex:1}}><Block height={4}/></View></View>}
    {variant === 'setup' ? <><Heading/><View style={{marginTop:20}}><Block height={14}/></View><View style={s.roles}>{[0,1].map(i=><View key={i} style={s.role}><Block width={44} height={44} round={22}/><Block width="70%" height={20}/></View>)}</View><Field/><View style={{marginTop:18}}><Block width="92%" height={14}/></View></>
      : variant === 'invite-code' ? <><Heading/><View style={{marginTop:20}}><Block height={14}/></View><Field/></>
      : variant === 'invite-nickname' ? <><Heading/><View style={s.avatar}><Block width={156} height={178} round={75}/></View><Field/><View style={{marginTop:18}}><Block width="92%" height={14}/></View></>
      : variant === 'invite-waiting' ? <><View style={s.hero}><Block width="34%"/><Heading/><Block height={14}/><Block width="80%" height={14}/><View style={s.avatar}><Block width={165} height={165} round={24}/></View></View><Field/></>
      : <><Heading/><View style={{marginTop:18}}><Block height={14}/></View><View style={{marginTop:variant==='invite-send'?40:28,alignItems:'center'}}><Block width={variant==='invite-send'?'100%':188} height={variant==='invite-send'?252:185} round={26}/></View><View style={{marginTop:24}}><Block width="92%" height={14}/></View></>}
    <Footer two={variant === 'invite-send' || variant === 'invite-waiting'}/>
  </View>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,paddingHorizontal:24,paddingTop:Platform.OS==='web'?56:12,paddingBottom:40},
 start:{flexGrow:1,paddingHorizontal:24,paddingTop:100,paddingBottom:24,alignItems:'center'},
 header:{height:20,flexDirection:'row',justifyContent:'space-between'},progress:{flexDirection:'row',gap:8,marginTop:10},
 roles:{flexDirection:'row',gap:8,marginTop:28},role:{flex:1,height:110,borderRadius:16,borderWidth:1,borderColor:'#E8D6C7',backgroundColor:'#FFFCF6',padding:13,gap:12},
 field:{marginTop:24,padding:15,gap:14,borderWidth:1,borderColor:'#E7CDBF',borderRadius:18,backgroundColor:'#FFFCF6'},
 avatar:{alignItems:'center',marginTop:16},hero:{marginTop:10,padding:18,gap:12,borderRadius:22,backgroundColor:'#FBE6D9'},
 footer:{marginTop:'auto',paddingTop:32,gap:10,width:'100%'},
});
