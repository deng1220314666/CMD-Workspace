using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyTitle("CMD Workspace Next")]
[assembly: AssemblyProduct("CMD Workspace Next")]
[assembly: AssemblyVersion("1.0.3.0")]
[assembly: AssemblyFileVersion("1.0.3.0")]
[assembly: AssemblyInformationalVersion("1.0.3")]

internal static class PortableLauncher
{
    private const string Title = "CMD Workspace Next";
    private const int Breakpoint = unchecked((int)0x80000003);

    private static int Launch(string file, bool compatibility)
    {
        var start = new ProcessStartInfo(file) {
            UseShellExecute = false,
            WorkingDirectory = Path.GetDirectoryName(file),
            Arguments = compatibility ? "--no-sandbox" : ""
        };
        start.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE");
        start.EnvironmentVariables.Remove("NODE_OPTIONS");
        start.EnvironmentVariables.Remove("VITE_DEV_SERVER_URL");
        using (var child = Process.Start(start)) {
            // The launcher is only responsible for early native startup failures.
            return child.WaitForExit(12000) ? child.ExitCode : 0;
        }
    }

    [STAThread]
    private static int Main()
    {
        try {
            string file = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "runtime", Title + ".exe");
            if (!File.Exists(file) || !File.Exists(Path.Combine(Path.GetDirectoryName(file), "resources", "app.asar")))
                throw new FileNotFoundException("请先完整解压 ZIP，保留同目录下的 runtime 文件夹。");
            int code = Launch(file, false);
            if (code == Breakpoint) {
                var answer = MessageBox.Show(
                    "启动提前退出（0x80000003）。Windows 可能无法为 Chromium 创建隔离桌面。\n\n" +
                    "建议先保存工作，重启 Windows 后再试。\n\n" +
                    "是否仅本次使用兼容模式？这会关闭 Chromium 进程沙箱，降低安全性。请仅在信任本机应用和项目时使用。下次启动仍会尝试正常模式。",
                    Title, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2);
                if (answer != DialogResult.Yes) return code;
                code = Launch(file, true);
            }
            if (code != 0)
                MessageBox.Show("启动失败，退出码 0x" + code.ToString("X8"), Title,
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
            return code;
        } catch (Exception error) {
            MessageBox.Show(error.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
