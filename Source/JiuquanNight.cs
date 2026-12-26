using System;
using System.Collections.Generic;
using System.IO;
using System.Globalization;
using System.Reflection;
using UnityEngine;
using KerbalKonstructs.Core;

[assembly: AssemblyTitle("Jiuquan Night")]
[assembly: AssemblyVersion("2.0.3.0")]
[assembly: KSPAssembly("JiuquanNight", 2, 0, 3)]
[assembly: KSPAssemblyDependency("KerbalKonstructs", 1, 12)]

namespace Jiuquan.Night
{
    // This component is added by KK to specified models only. It never moves
    // a scenery transform or edits a prefab, rigid body, collider or animation.
    public sealed class NightRig : StaticModule
    {
        public string rig = "";
        public string anchor = "";
        RigState state;
        void Start() {
            if (state != null || staticInstance == null || String.IsNullOrEmpty(rig)) return;
            state = new RigState(transform, rig, staticInstance.CelestialBody, null);
            state.Bind(anchor);
            state.Register();
        }
        void OnEnable() { if (state != null) state.Register(); }
        void LateUpdate() { if (state != null) NightBus.Tick(); }
        void OnDisable() { if (state != null) state.Detach(); }
        void OnDestroy() { if (state != null) state.Release(); state = null; }
    }

    internal sealed class Fixture
    {
        internal string key, kind;
        internal float power, reach, cone;
        internal Vector3 p, axis;
        internal Color color;
        static float Real(string s) { return Single.Parse(s, CultureInfo.InvariantCulture); }
        static Vector3 Vec(string s) {
            var f=s.Split(',');
            return new Vector3(Real(f[0]),Real(f[1]),Real(f[2]));
        }
        internal Fixture(string s) {
            var t=s.Split(';');
            key=t[0]; kind=t[1]; int c=Int32.Parse(t[2],NumberStyles.HexNumber);
            color=new Color(((c>>16)&255)/255f,((c>>8)&255)/255f,(c&255)/255f);
            power=Real(t[3]); reach=Real(t[4]); cone=Real(t[5]);
            p=Vec(t[6]); axis=Vec(t[7]).normalized;
        }
        static readonly Dictionary<string,List<Fixture>> map = new Dictionary<string,List<Fixture>>();
        internal static List<Fixture> For(string id) {
            if (map.Count==0) {
                using(var reader=new StreamReader(typeof(Fixture).Assembly.GetManifestResourceStream("Jiuquan.Fixtures"))) {
                    string line;
                    while((line=reader.ReadLine())!=null) {
                        if (line.Length==0 || line[0]=='#') continue;
                        var a=new Fixture(line);
                        if (!map.ContainsKey(a.key)) map.Add(a.key,new List<Fixture>());
                        map[a.key].Add(a);
                    }
                }
            }
            List<Fixture> list;
            map.TryGetValue(id,out list); return list;
        }
    }

    internal sealed class Lens
    {
        static readonly int Emission = Shader.PropertyToID("_EmissiveColor");
        readonly Renderer renderer;
        readonly int slot;
        readonly Color baseColor;
        readonly float scale;
        readonly MaterialPropertyBlock block = new MaterialPropertyBlock();
        float last=-2f;
        Lens(Renderer r,int index,Material m,float factor) {
            renderer=r; slot=index; baseColor=m.GetColor(Emission); scale=factor;
        }
        internal static void Collect(List<Lens> result,Transform root,Part part) {
            foreach(Renderer r in root.GetComponentsInChildren<Renderer>(true)) {
                if (part!=null && r.GetComponentInParent<Part>()!=part) continue;
                string n=r.name;
                // Intentionally leave illuminated control panels usable by day.
                if (n.Contains("Button") || n.Contains("Switch") || n.Contains("CallBox") ||
                    n.Contains("Door") || n.Contains("Pilot") || n.Contains("Guide")) continue;
                Material[] slots=r.sharedMaterials;
                for(int j=0;j<slots.Length;++j) {
                    Material m=slots[j];
                    if (m==null || !m.HasProperty(Emission)) continue;
                    string mn=m.name;
                    if (!(mn.StartsWith("!JQC_Enamel") || mn.StartsWith("!JQ25_Lens") ||
                          mn.StartsWith("JSLC_Worklighting") || mn.StartsWith("JQ_Finishes1") ||
                          mn.StartsWith("JQ27FFE8C3E") || mn.StartsWith("JQ27FFEDCAE") ||
                          mn.StartsWith("JQ27FFEAC3E") || mn.StartsWith("JQ27FFD590E") ||
                          n=="JQNightLamp")) continue;
                    result.Add(new Lens(r,j,m,n=="JQNightLamp" ? 2.3f : 1.17f));
                }
            }
        }
        internal void Apply(float value) {
            if (renderer==null || Mathf.Abs(last-value)<.002f) return;
            last=value;
            renderer.GetPropertyBlock(block,slot);
            Color v=baseColor*(value<0f ? 1f : scale*value);
            v.a=baseColor.a;
            block.SetColor(Emission,v);
            renderer.SetPropertyBlock(block,slot);
        }
    }

    internal sealed class Lamp
    {
        internal readonly Transform basis;
        readonly Fixture data;
        readonly float strength, weight;
        readonly bool original, wasEnabled;
        internal Light light;
        internal float score, target, current;
        internal Lamp(Light existing) {
            light=existing; basis=existing.transform; original=true;
            strength=light.intensity; wasEnabled=light.enabled;
            weight=light.range>=20 ? 1.20f : .87f;
            light.enabled=false;
        }
        internal Lamp(Transform t, Fixture f) {
            basis=t; data=f; strength=f.power;
            weight=f.kind=="bank" ? 2.8f : f.kind=="flood" ? 2.2f :
                f.kind=="road" ? .7f : f.kind=="yard" ? .54f : f.kind=="beacon" ? .30f : 1f;
        }
        internal Vector3 Location {
            get { return original ? basis.position : basis.TransformPoint(data.p); }
        }
        internal void Consider(Vector3 eye, Vector3 focus, float night) {
            target=0;
            if (night<=.001f || basis==null || !basis.gameObject.activeInHierarchy) return;
            Vector3 p=Location;
            Vector3 delta=p-eye;
            float camDist=delta.sqrMagnitude, shipDist=(p-focus).sqrMagnitude;
            float near=Mathf.Min(camDist,shipDist);
            if (near>=810000f) return;
            // Keep the subject of a tracking shot lit even across a nearer row of lamps.
            float along=Vector3.Dot(delta,NightBus.forward);
            float cost=along>0f ? Mathf.Max(0f,camDist-.89f*along*along) : camDist*1.6f;
            float d2=Mathf.Min(cost,shipDist*1.25f);
            float fade=1f-Mathf.SmoothStep(0f,1f,(Mathf.Sqrt(near)-530f)/370f);
            score=weight*(current>.02f ? 1.12f : 1f)*fade/(420f+d2);
            target=fade*night;
            NightBus.Offer(this);
        }
        void Spawn() {
            var o=new GameObject("JQN_"+data.kind);
            o.layer=basis.gameObject.layer;
            Transform t=o.transform;
            t.SetParent(basis,false); t.localPosition=data.p+(data.kind=="bank" ? data.axis*.315f : Vector3.zero);
            if(data.cone>0) t.localRotation=Look(data.axis);
            light=o.AddComponent<Light>();
            light.enabled=false;
            light.type=data.cone>0?LightType.Spot:LightType.Point;
            light.shadows=LightShadows.None;
            light.renderMode=LightRenderMode.Auto;
            light.range=data.reach; light.color=data.color;
            if (data.cone>0) light.spotAngle=data.cone;
            // Local vessel, terrain and scenery only, never scaled space or UI.
            light.cullingMask=(1<<0)|(1<<4)|(1<<15)|(1<<19)|(1<<21);
        }
        internal static Quaternion Look(Vector3 v) {
            return Quaternion.LookRotation(v, Mathf.Abs(v.y)>.99f ? Vector3.forward : Vector3.up);
        }
        internal void Drive(float wanted, float step) {
            if (wanted<=0 && current<=0) { if(light!=null && light.enabled) light.enabled=false; return; }
            if (basis==null || (original && light==null)) { current=0;return; }
            if (light==null) Spawn();
            current=Mathf.MoveTowards(current,wanted,step);
            light.intensity=strength*current*NightBus.gain;
            light.enabled=current>.001f;
        }
        internal void Restore() {
            if (light==null) return;
            if (original) {light.intensity=strength; light.enabled=wasEnabled;}
            else UnityEngine.Object.Destroy(light.gameObject);
        }
    }

    internal sealed class RigState
    {
        readonly Transform root;
        readonly string id;
        readonly CelestialBody body;
        readonly Part part;
        readonly List<Lens> lenses=new List<Lens>();
        internal readonly List<Lamp> sources=new List<Lamp>();
        readonly List<GameObject> props=new List<GameObject>();
        internal RigState(Transform r,string key,CelestialBody b,Part p) {
            root=r; id=key; body=b; part=p;
        }
        void Fitting(Transform t,Fixture f) {
            bool bank=f.kind=="bank";
            GameObject go=GameDatabase.Instance.GetModel(bank ? "JiuquanNight/JQNightBank" : "JiuquanNight/JQNightRed");
            if (go==null) { Debug.LogWarning("[JiuquanNight] Missing fitting on "+id); return; }
            go.name=bank ? "JQNightBank" : "JQNightRed";
            go.transform.SetParent(t,false);
            go.transform.localPosition=f.p-(bank ? Vector3.up*3.6f : Vector3.zero);
            go.transform.localRotation=Quaternion.identity;
            if (bank) {
                Vector3 az=new Vector3(f.axis.x,0,f.axis.z);
                if (az.sqrMagnitude>.001f) go.transform.localRotation=Quaternion.LookRotation(az);
                var head=go.transform.Find("Head");
                if (head!=null) head.localRotation=Quaternion.Inverse(go.transform.localRotation)*Lamp.Look(f.axis);
                else Debug.LogWarning("[JiuquanNight] Lamp yoke not found on "+id);
            }
            foreach(Transform child in go.GetComponentsInChildren<Transform>(true))
                child.gameObject.layer=t.gameObject.layer;
            go.SetActive(true);props.Add(go);
        }
        internal void Bind(string path) {
            NightBus.Configure();
            foreach(Light light in root.GetComponentsInChildren<Light>(true)) {
                if (part!=null) {
                    if (light.GetComponentInParent<Part>()!=part) continue;
                    string n=light.name;
                    if (!n.StartsWith("JQSeatLight") && !n.StartsWith("JQBridgeLamp") &&
                        !n.StartsWith("HDWorkLightTask") && !n.StartsWith("JQ12Gallery")) continue;
                }
                if (light.type==LightType.Point || light.type==LightType.Spot)
                    sources.Add(new Lamp(light));
            }
            if (part==null) {
                var list=Fixture.For(id);
                Transform t=String.IsNullOrEmpty(path) ? root : root.Find(path);
                if (t==null) Debug.LogWarning("[JiuquanNight] Missing animated anchor "+id+" / "+path);
                else if (list!=null) foreach(var f in list) {
                    if (f.kind=="bank" || f.kind=="beacon") Fitting(t,f);
                    sources.Add(new Lamp(t,f));
                }
            }
            Lens.Collect(lenses,root,part);
            if (NightBus.report) Debug.Log("[JiuquanNight] Ready "+id+" lamps="+sources.Count+" lenses="+lenses.Count+" fittings="+props.Count);
        }
        internal void Register() { if (!NightBus.rigs.Contains(this)) {NightBus.rigs.Add(this);NightBus.rescan=true;} }
        internal void Detach() {
            NightBus.rigs.Remove(this);
            foreach(var lamp in sources) {lamp.Drive(0,2); NightBus.playing.Remove(lamp);}
            NightBus.rescan=true;
        }
        internal void Release() {
            Detach();
            foreach(var lamp in sources) lamp.Restore();
            foreach(var item in lenses) item.Apply(-1f);
            foreach(var go in props) if(go!=null) UnityEngine.Object.Destroy(go);
            sources.Clear();lenses.Clear();props.Clear();
        }
        internal float Sample(Vector3 eye,Vector3 focus,bool local) {
            if (root==null) return 0;
            CelestialBody planet=part==null?body:(part.vessel==null?null:part.vessel.mainBody);
            float fade=0;
            if (planet!=null && Planetarium.fetch!=null && Planetarium.fetch.Sun!=null) {
                Vector3d sun=(Planetarium.fetch.Sun.position-planet.position).normalized;
                Vector3d up=((Vector3d)root.position-planet.position).normalized;
                fade=NightBus.Twilight((float)Vector3d.Dot(up,sun));
            }
            foreach(var lens in lenses) lens.Apply(fade);
            if(local && fade>0 && Mathf.Min((root.position-eye).sqrMagnitude,(root.position-focus).sqrMagnitude)<16000000f)
                foreach(var f in sources)f.Consider(eye,focus,fade);
            return fade;
        }
    }

    internal static class NightBus
    {
        internal static readonly List<RigState> rigs=new List<RigState>();
        internal static readonly List<Lamp> playing=new List<Lamp>(48);
        static readonly List<Lamp> best=new List<Lamp>(48);
        internal static Vector3 forward;
        internal static bool rescan, report;
        internal static float gain=1f;
        static bool ready;
        static int cap=24, prevFrame=-1;
        static float refresh;
        internal static void Configure() {
            if (ready) return;
            ConfigNode[] settings=GameDatabase.Instance.GetConfigNodes("JIUQUAN_NIGHT");
            ConfigNode node=settings.Length>0 ? settings[settings.Length-1] : null;
            if(node!=null) {
                int n;float f;
                if (Int32.TryParse(node.GetValue("maxLights"),out n))cap=Mathf.Clamp(n,0,48);
                if (Single.TryParse(node.GetValue("intensity"),NumberStyles.Float,CultureInfo.InvariantCulture,out f) && !Single.IsNaN(f))gain=Mathf.Clamp(f,0f,2f);
                Boolean.TryParse(node.GetValue("diagnostics"),out report);
            }
            ready=true;
        }
        // Sun direction dotted with local up. Smoothly fade between +3 and -5 degrees.
        internal static float Twilight(float sine) {
            return Mathf.SmoothStep(0f,1f,(.052336f-sine)/.139492f);
        }
        internal static void Offer(Lamp f) {
            if (cap==0 || gain<=0f) return;
            int k=best.Count;
            while (k>0 && best[k-1].score<f.score) --k;
            if (k>=cap) return;
            if (best.Count==cap) best.RemoveAt(cap-1);
            best.Insert(k,f);
        }
        internal static void Tick() {
            if(prevFrame==Time.frameCount) return;
            prevFrame=Time.frameCount;
            float now=Time.realtimeSinceStartup;
            if (rescan || now>=refresh) {
                rescan=false; refresh=now+.18f;
                best.Clear();
                bool flight=HighLogic.LoadedSceneIsFlight;
                Camera camera=(flight && FlightCamera.fetch!=null)?FlightCamera.fetch.mainCamera:Camera.main;
                bool local=(flight || HighLogic.LoadedScene==GameScenes.SPACECENTER) && camera!=null && !(flight && MapView.MapIsEnabled);
                forward=camera!=null ? camera.transform.forward : Vector3.zero;
                Vector3 eye=camera!=null ? camera.transform.position:Vector3.zero;
                Vector3 focus=(flight && FlightGlobals.ActiveVessel!=null)?FlightGlobals.ActiveVessel.transform.position:eye;
                foreach(var rig in rigs) rig.Sample(eye,focus,local);
                foreach(var f in playing) if(!best.Contains(f))f.target=0;
            }
            float dt=Mathf.Clamp(Time.unscaledDeltaTime,.001f,.12f);
            for(int i=playing.Count-1;i>=0;--i) {
                Lamp f=playing[i];f.Drive(f.target,dt*3.6f);
                if (f.current<=0 && f.target<=0)playing.RemoveAt(i);
            }
            // Reuse the budget only when a fading source has actually switched off.
            if (playing.Count<cap) foreach(var f in best) {
                if (f.target<=0 || playing.Contains(f) || f.basis==null) continue;
                playing.Add(f);f.Drive(f.target,dt*3.6f);if(playing.Count==cap)break;
            }
        }
    }
}

// Restrict the moving-base module to the named JQV/JQFHD parts. Avoid capturing
// attached vehicle lights. Never write to a craft or to the flight controls.
public sealed class JQNightBase : PartModule
{
    Jiuquan.Night.RigState state;
    public override void OnStart(StartState mode) {
        base.OnStart(mode);
        if(!HighLogic.LoadedSceneIsFlight || part==null || state!=null) return;
        state=new Jiuquan.Night.RigState(part.transform,part.name,null,part);
        state.Bind(""); state.Register();
    }
    void LateUpdate() { if(state!=null) Jiuquan.Night.NightBus.Tick(); }
    void OnEnable() { if(state!=null)state.Register(); }
    void OnDisable() { if(state!=null)state.Detach(); }
    void OnDestroy() { if(state!=null)state.Release(); state=null; }
}
