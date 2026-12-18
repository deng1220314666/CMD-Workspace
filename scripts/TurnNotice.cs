using System;
using System.IO.Pipes;
using System.Text;
using System.Collections.Generic;
using System.Web.Script.Serialization;

class TurnNotice {
    static int Main(string[] args) {
        if (args.Length != 1) return 1;
        try {
            if (args[0] != "--test" && args[0] != "--stop") {
                var data = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(args[0]);
                object kind;
                if (data == null || !data.TryGetValue("type", out kind) || !Equals(kind, "agent-turn-complete")) return 0;
            }
            var pipe = Environment.GetEnvironmentVariable("CW_TURN_PIPE");
            var token = Environment.GetEnvironmentVariable("CW_TURN_TOKEN");
            Guid id;
            if (pipe == null || !pipe.StartsWith("cw-turn-") || !Guid.TryParseExact(pipe.Substring(8), "D", out id)
                || !Guid.TryParseExact(token, "D", out id)) return 1;
            using (var client = new NamedPipeClientStream(".", pipe, PipeDirection.Out, PipeOptions.None,
                System.Security.Principal.TokenImpersonationLevel.Anonymous)) {
                client.Connect(750);
                var bytes = Encoding.ASCII.GetBytes(token);
                client.Write(bytes, 0, bytes.Length);
            }
            return 0;
        } catch { return 1; }
    }
}
