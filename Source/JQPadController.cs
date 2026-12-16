using System;
using UnityEngine;
using System.Collections.Generic;
using System.Reflection;
[assembly: AssemblyTitle("Jiuquan VAB")]
[assembly: AssemblyVersion("0.2.7.0")]
[assembly: KSPAssembly("JiuquanVAB",0,2)]

// Animation poses are entirely inside the .mu files. No procedural motion,
// per-frame Transform writes, or scene-wide searches.
public sealed class JQPadController : PartModule
{
    [KSPField] public string clipA = "";
    [KSPField] public string clipB = "";
    [KSPField] public string clipC = "";
    [KSPField] public string labelA = "外层平台";
    [KSPField] public string labelB = "内层平台";
    [KSPField] public string labelC = "移动勤务塔";
    [KSPField] public int clearOnStage = 3;
    [KSPField(isPersistant=true)] public int targetMask = 0;
    [KSPField(isPersistant=true)] public bool separated = false;
    [KSPField(guiActive=true,guiActiveEditor=true,guiName="塔架")] public string status = "就绪";

    private readonly Animation[] sources = new Animation[3];
    private readonly AnimationState[] states = new AnimationState[3];
    private readonly string[] labels = new string[3];
    private bool watching;
    private float nextStatus;
    private bool LocalFlight { get {return HighLogic.LoadedSceneIsFlight && part!=null;} }

    // For a fixed-length base, position the rigid foot at the KSP spawn surface.
    // The stock LaunchClamp handles the ground joint and all release physics.
    public void OnPutToGround(PartHeightQuery q)
    {
        if(part==null || q==null || part.parent==null) return;
        Transform foot=part.FindModelTransform("JQGroundDatum");
        if(!foot) return;
        float h=foot.position.y;
        if(float.IsNaN(h)||float.IsInfinity(h)) return;
        q.lowestPoint=h;
        if(q.lowestOnParts!=null) q.lowestOnParts[part]=h;
    }

    public override void OnStart(StartState state)
    {
        base.OnStart(state);
        if(!HighLogic.LoadedSceneIsEditor&&!HighLogic.LoadedSceneIsFlight) return;
        string[] keys={clipA,clipB,clipC};
        string[] names={labelA,labelB,labelC};
        string[] events={"SwitchA","SwitchB","SwitchC"};
        string[] actions={"ActionA","ActionB","ActionC"};
        for(int i=0;i<3;++i)
        {
            labels[i]=names[i];
            if(!String.IsNullOrEmpty(keys[i]))
            {
                foreach(Animation src in part.FindModelAnimators(keys[i]))
                    if(src && src[keys[i]]!=null) {sources[i]=src;states[i]=src[keys[i]];break;}
                if(states[i]==null) Debug.LogError("[JQVAB] Clip unavailable: "+keys[i]+" on "+part.name);
            }
            bool valid=states[i]!=null;
            Events[events[i]].active=valid;
            Events[events[i]].guiName=names[i]+" · 切换";
            Actions[actions[i]].active=valid;
            Actions[actions[i]].guiName=names[i]+" · 切换";
            if(!valid) continue;
            var st=states[i];
            sources[i].cullingType=AnimationCullingType.AlwaysAnimate;
            st.wrapMode=WrapMode.ClampForever;
            st.speed=0f;
            st.normalizedTime=(targetMask&(1<<i))==0 ? 0f : 1f;
            st.weight=1f; st.enabled=true;
            sources[i].Sample();
        }
        if(LocalFlight)
        {
            GameEvents.onPartDeCouple.Add(OnSeparated);
            watching=true;
        }
        Report();
    }
    private void OnDestroy()
    {
        if(watching) GameEvents.onPartDeCouple.Remove(OnSeparated);
        watching=false;
    }
    private void OnSeparated(Part p)
    {
        if(p==part && LocalFlight) Stage();
    }
    public override void OnActive()
    {
        base.OnActive();
        if(LocalFlight) Stage();
    }
    private void Stage()
    {
        if(separated) return;
        separated=true;
        Clear();
    }
    private void Move(int i,bool open)
    {
        AnimationState st=states[i];
        if(st==null||!sources[i])return;
        int flag=1<<i;
        if(open)targetMask|=flag;else targetMask&=~flag;
        float t=Mathf.Clamp01(st.normalizedTime);
        if((open && t>=.999999f)||(!open && t<=.000001f))
        {
            st.speed=0f;st.normalizedTime=open?1f:0f;
            st.enabled=true;st.weight=1f;
            sources[i].Sample();Report();return;
        }
        sources[i].Play(st.name,PlayMode.StopSameLayer);
        st.wrapMode=WrapMode.ClampForever;
        st.normalizedTime=t;
        st.speed=open ? 1f : -1f;
        st.enabled=true;st.weight=1f;
        Report();
    }
    private void Flip(int i){Move(i,(targetMask&(1<<i))==0);}
    private void Report()
    {
        var list=new List<string>();
        for(int i=0;i<3;i++)
        {
            var s=states[i];if(s==null||!sources[i])continue;
            float t=Mathf.Clamp01(s.normalizedTime);
            list.Add(labels[i]+" "+Mathf.RoundToInt(t*100f)+"%");
        }
        status=String.Join(" / ",list.ToArray());
    }
    public void Update()
    {
        if(Time.unscaledTime<nextStatus)return;
        nextStatus=Time.unscaledTime+.2f;Report();
    }
    [KSPEvent(guiActive=true,guiActiveEditor=true,guiName="平台 A")] public void SwitchA(){Flip(0);}
    [KSPEvent(guiActive=true,guiActiveEditor=true,guiName="平台 B")] public void SwitchB(){Flip(1);}
    [KSPEvent(guiActive=true,guiActiveEditor=true,guiName="平台 C")] public void SwitchC(){Flip(2);}
    [KSPEvent(guiActive=true,guiActiveEditor=true,guiName="全部避让")] public void Clear()
    {
        for(int i=0;i<3;++i) if((clearOnStage&(1<<i))!=0) Move(i,true);
    }
    [KSPAction("平台 A")] public void ActionA(KSPActionParam x){SwitchA();}
    [KSPAction("平台 B")] public void ActionB(KSPActionParam x){SwitchB();}
    [KSPAction("平台 C")] public void ActionC(KSPActionParam x){SwitchC();}
    [KSPAction("全部避让")] public void ClearAction(KSPActionParam x){Clear();}
}
