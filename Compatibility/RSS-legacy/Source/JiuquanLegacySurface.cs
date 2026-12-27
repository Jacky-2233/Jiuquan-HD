// Jiuquan HD 2.0.4-RSS-legacy. Compiled for KSP 1.12.5 and Kopernicus 246.
// This class is instantiated by the legacy Earth config only. No change to other bodies.
using System;
using UnityEngine;
using Kopernicus.Configuration.Parsing;
using Kopernicus.Configuration.ModLoader;
using Kopernicus.ConfigParser.Attributes;

[assembly: KSPAssembly("JiuquanLegacySurface", 2, 0, 4)]
[assembly: KSPAssemblyDependency("Kopernicus", 1, 0)]
[assembly: KSPAssemblyDependency("Kopernicus.Parser", 1, 0)]
[assembly: System.Reflection.AssemblyVersion("2.0.4.0")]

namespace Jiuquan.Legacy
{
    public sealed class JiuquanLegacySurface : ModLoader<PQSMod_JiuquanLegacySurface>
    {
        [ParserTarget("colorMap", Optional = true)]
        public MapSOParserRGB<MapSO> ColorMap
        {
            get { return Mod.map; }
            set { Mod.map = value; }
        }
    }

    public sealed class PQSMod_JiuquanLegacySurface : PQSMod
    {
        // Metres and degrees in the game world. Local axes match the three KK GroupCenters.
        const double Deg = Math.PI / 180.0;
        const double West = 100.035, East = 100.76775145917;
        const double South = 40.91, North = 41.35952723998;
        public MapSO map;

        // Tangent-plane coordinates keep the bases flat even at the far end of the transfer road.
        sealed class Apron
        {
            readonly double sinLat, cosLat, sinLon, cosLon, co, si;
            readonly double refZ, cx, cy, hw, hh, fade;
            readonly int index;
            public Apron(int id, double lat, double lon, double heading, double level,
                         double centerX, double centerY, double width, double height, double blend)
            {
                index = id;
                sinLat = Math.Sin(lat * Deg); cosLat = Math.Cos(lat * Deg);
                sinLon = Math.Sin(lon * Deg); cosLon = Math.Cos(lon * Deg);
                co = Math.Cos(heading * Deg); si = Math.Sin(heading * Deg);
                refZ = level; cx = centerX; cy = centerY; hw = width; hh = height; fade = blend;
            }
            public void Shape(PQS.VertexBuildData data, double radius, double x, double y, double z)
            {
                double horizontal = x * cosLon + z * sinLon;
                double dot = horizontal * cosLat + y * sinLat;
                if (dot < 0.9999997) return;
                double tangent = (radius + refZ) / dot;
                double east = (z * cosLon - x * sinLon) * tangent;
                double north = (y * cosLat - horizontal * sinLat) * tangent;
                double a = co * east - si * north;
                double b = si * east + co * north;
                double outer = Math.Max(Math.Abs(a - cx) - hw, Math.Abs(b - cy) - hh);
                if (outer >= fade) return;
                if (index == 0)
                {
                    // The ground mesh covers these recesses except for the two flame channels.
                    tangent -= 7.6 * (1.0 - Smooth((Math.Max(Math.Abs(a) - 56, Math.Abs(b - 1) - 27)) / 78.0));
                    tangent -= 5.2 * (1.0 - Smooth((Math.Max(Math.Abs(a - 216) - 27, Math.Abs(b - 810) - 39)) / 73.0));
                }
                // Keep the station and Stock KSC runway clear when KSCSwitcher selects Jiuquan.
                double weight = 1.0 - Smooth(outer / fade);
                if (index == 2 && b > hh)
                    weight = Math.Min(weight, 1.0 - Smooth((b - hh) / 1075.0));
                data.vertHeight += (tangent - data.vertHeight) * weight;
            }
        }
        static readonly Apron[] Areas = {
            new Apron(0, 40.95788, 100.29141, 47.96, 1078.0, -1025, 236, 1825, 1255, 655),
            new Apron(1, 41.3095378406, 100.3344583609, 308.0, 1034.0, -123, -187, 638, 570, 490),
            new Apron(2, 41.089626507, 100.5009912565, 312.80849856, 1052.0, 0, 0, 1525, 1525, 1540)
        };
        static double Smooth(double x)
        {
            if (x <= 0) return 0;
            if (x >= 1) return 1;
            return x * x * (3.0 - 2.0 * x);
        }
        public override void OnSetup()
        {
            requirements = PQS.ModiferRequirements.MeshColorChannel | PQS.ModiferRequirements.VertexMapCoords;
        }
        static bool Region(PQS.VertexBuildData v, out double x, out double y, out double z)
        {
            Vector3d p = v.directionFromCenter;
            x = p.x; y = p.y; z = p.z;
            // Reject remote terrain before doing any trigonometry or touching the local raster.
            if (y < .651 || y > .665 || x < -.146 || x > -.126 || z < .729 || z > .753) return false;
            double length2 = x*x + y*y + z*z;
            if (Math.Abs(length2 - 1) > 1e-13)
            {
                double inv = 1.0 / Math.Sqrt(length2);
                x *= inv; y *= inv; z *= inv;
            }
            return true;
        }
        public override void OnVertexBuildHeight(PQS.VertexBuildData d)
        {
            double x, y, z;
            if (!Region(d, out x, out y, out z)) return;
            double radius = sphere.radius;
            for (int i = 0; i < Areas.Length; i++)
                Areas[i].Shape(d, radius, x, y, z);
        }
        public override void OnVertexBuild(PQS.VertexBuildData d)
        {
            double x, y, z;
            if (!Region(d, out x, out y, out z) || map == null) return;
            double lon = Math.Atan2(z, x) / Deg;
            double lat = Math.Asin(y) / Deg;
            if (lon <= West || lon >= East || lat <= South || lat >= North) return;
            double u = (lon-West)/(East-West), v = (North-lat)/(North-South);
            double edge = Math.Min(Math.Min(u, 1-u)*6144.0, Math.Min(v, 1-v)*4992.0);
            Color c = map.GetPixelColor(u,v);
            c.a = d.vertColor.a;
            d.vertColor = Color.Lerp(d.vertColor,c,(float)Smooth(edge/262.0));
        }
    }
}
