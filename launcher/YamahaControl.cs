using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Management;
using System.Net;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace YamahaControlLauncher
{
    internal sealed class FirstRunDialog : Form
    {
        public string SelectedMode { get; private set; }
        public int SelectedWidth { get; private set; }
        public int SelectedHeight { get; private set; }

        private readonly RadioButton _rbPhone;
        private readonly RadioButton _rbFullscreen;
        private readonly RadioButton _rbMaximized;
        private readonly RadioButton _rbCustom;
        private readonly NumericUpDown _numW;
        private readonly NumericUpDown _numH;

        public FirstRunDialog(Icon appIcon, string currentMode, int curW, int curH)
        {
            SelectedMode = "phone";
            SelectedWidth = curW;
            SelectedHeight = curH;

            Text = "Yamaha MusicCast Control — Pierwsze uruchomienie";
            Icon = appIcon;
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            ClientSize = new Size(430, 315);
            BackColor = Color.FromArgb(19, 17, 16);
            ForeColor = Color.FromArgb(243, 239, 232);
            Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);

            var lblBrand = new Label
            {
                Text = "YAMAHA  MUSICCAST CONTROL",
                Font = new Font("Segoe UI", 11f, FontStyle.Bold),
                ForeColor = Color.FromArgb(243, 239, 232),
                Location = new Point(22, 18),
                AutoSize = true
            };

            var lblSub = new Label
            {
                Text = "Wybierz, w jakim rozmiarze aplikacja ma się uruchamiać:",
                ForeColor = Color.FromArgb(182, 175, 165),
                Location = new Point(22, 46),
                AutoSize = true
            };

            _rbPhone = MakeRadio("Rozmiar telefonu (430 × 840) — domyślny", 26, 82);
            _rbFullscreen = MakeRadio("Pełny ekran (Fullscreen F11)", 26, 112);
            _rbMaximized = MakeRadio("Zmaksymalizowane okno (cały ekran z paskiem)", 26, 142);
            _rbCustom = MakeRadio("Własny rozmiar (px):", 26, 172);

            _numW = new NumericUpDown
            {
                Minimum = 320,
                Maximum = 3840,
                Value = Math.Max(320, Math.Min(3840, curW)),
                Location = new Point(195, 170),
                Width = 78,
                BackColor = Color.FromArgb(10, 9, 8),
                ForeColor = Color.FromArgb(243, 239, 232)
            };
            var lblX = new Label
            {
                Text = "×",
                Location = new Point(279, 173),
                AutoSize = true,
                ForeColor = Color.FromArgb(182, 175, 165)
            };
            _numH = new NumericUpDown
            {
                Minimum = 420,
                Maximum = 2160,
                Value = Math.Max(420, Math.Min(2160, curH)),
                Location = new Point(298, 170),
                Width = 78,
                BackColor = Color.FromArgb(10, 9, 8),
                ForeColor = Color.FromArgb(243, 239, 232)
            };

            _numW.ValueChanged += (s, e) => { _rbCustom.Checked = true; };
            _numH.ValueChanged += (s, e) => { _rbCustom.Checked = true; };

            switch ((currentMode ?? "phone").ToLowerInvariant())
            {
                case "fullscreen": _rbFullscreen.Checked = true; break;
                case "maximized": _rbMaximized.Checked = true; break;
                case "custom": _rbCustom.Checked = true; break;
                default: _rbPhone.Checked = true; break;
            }

            var lblHint = new Label
            {
                Text = "Rozmiar możesz później zmienić w dowolnym momencie w Ustawieniach.",
                ForeColor = Color.FromArgb(148, 141, 132),
                Font = new Font("Segoe UI", 8.5f),
                Location = new Point(22, 214),
                Size = new Size(386, 32)
            };

            var btnStart = new Button
            {
                Text = "ZAPISZ I URUCHOM",
                Location = new Point(22, 256),
                Size = new Size(386, 38),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(28, 72, 46),
                ForeColor = Color.FromArgb(220, 252, 231),
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            btnStart.FlatAppearance.BorderColor = Color.FromArgb(52, 211, 153);
            btnStart.FlatAppearance.BorderSize = 1;
            btnStart.Click += (s, e) =>
            {
                if (_rbFullscreen.Checked) SelectedMode = "fullscreen";
                else if (_rbMaximized.Checked) SelectedMode = "maximized";
                else if (_rbCustom.Checked) SelectedMode = "custom";
                else SelectedMode = "phone";

                SelectedWidth = (int)_numW.Value;
                SelectedHeight = (int)_numH.Value;
                DialogResult = DialogResult.OK;
                Close();
            };

            AcceptButton = btnStart;

            Controls.Add(lblBrand);
            Controls.Add(lblSub);
            Controls.Add(_rbPhone);
            Controls.Add(_rbFullscreen);
            Controls.Add(_rbMaximized);
            Controls.Add(_rbCustom);
            Controls.Add(_numW);
            Controls.Add(lblX);
            Controls.Add(_numH);
            Controls.Add(lblHint);
            Controls.Add(btnStart);
        }

        private RadioButton MakeRadio(string text, int x, int y)
        {
            return new RadioButton
            {
                Text = text,
                Location = new Point(x, y),
                AutoSize = true,
                ForeColor = Color.FromArgb(243, 239, 232),
                BackColor = Color.Transparent
            };
        }
    }

    internal sealed class TrayAppContext : ApplicationContext
    {
        private readonly string _appDir;
        private readonly string _serverJs;
        private readonly string _configPath;
        private readonly int _port;
        private readonly string _url;
        private readonly NotifyIcon _trayIcon;
        private readonly EventWaitHandle _openSignal;
        private readonly Thread _signalThread;
        private volatile bool _exiting;
        private Process _serverProcess;

        public TrayAppContext(EventWaitHandle openSignal)
        {
            _openSignal = openSignal;
            _appDir = Path.GetDirectoryName(Application.ExecutablePath) ?? AppDomain.CurrentDomain.BaseDirectory;
            _serverJs = Path.Combine(_appDir, "server.js");
            _configPath = Path.Combine(_appDir, "config.json");
            _port = ReadPortFromConfig(_configPath);
            _url = "http://127.0.0.1:" + _port;

            if (!File.Exists(_serverJs))
            {
                MessageBox.Show(
                    "Nie znaleziono pliku server.js w folderze:\n" + _appDir,
                    "Yamaha MusicCast Control",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                ExitThread();
                return;
            }

            Icon appIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath) ?? SystemIcons.Application;

            // Show first-run window size picker if not yet configured
            HandleFirstRunIfNeeded(appIcon);

            var menu = new ContextMenuStrip();
            var openItem = new ToolStripMenuItem("Otwórz Yamaha Control", null, (s, e) => EnsureServerAndOpenWindow(true));
            openItem.Font = new Font(openItem.Font, FontStyle.Bold);

            var browserItem = new ToolStripMenuItem("Otwórz w domyślnej przeglądarce", null, (s, e) => EnsureServerAndOpenWindow(false));
            var folderItem = new ToolStripMenuItem("Otwórz folder aplikacji", null, (s, e) => OpenFolder());
            var exitItem = new ToolStripMenuItem("Zakończ i zatrzymaj serwer", null, (s, e) => ShutdownAll());

            menu.Items.Add(openItem);
            menu.Items.Add(browserItem);
            menu.Items.Add(folderItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(exitItem);

            _trayIcon = new NotifyIcon
            {
                Icon = appIcon,
                Text = "Yamaha MusicCast Control",
                ContextMenuStrip = menu,
                Visible = true
            };
            _trayIcon.DoubleClick += (s, e) => EnsureServerAndOpenWindow(true);

            _signalThread = new Thread(ListenForReopenSignal) { IsBackground = true };
            _signalThread.Start();

            EnsureServerAndOpenWindow(true);
        }

        private void HandleFirstRunIfNeeded(Icon appIcon)
        {
            try
            {
                var ser = new JavaScriptSerializer();
                Dictionary<string, object> cfg = null;

                if (File.Exists(_configPath))
                {
                    string raw = File.ReadAllText(_configPath);
                    cfg = ser.Deserialize<Dictionary<string, object>>(raw);
                }
                if (cfg == null) cfg = new Dictionary<string, object>();

                bool firstRunDone = cfg.ContainsKey("firstRunDone") && Convert.ToBoolean(cfg["firstRunDone"]);
                if (firstRunDone) return;

                string mode = cfg.ContainsKey("windowMode") ? Convert.ToString(cfg["windowMode"]) : "phone";
                int w = cfg.ContainsKey("windowWidth") ? Convert.ToInt32(cfg["windowWidth"]) : 430;
                int h = cfg.ContainsKey("windowHeight") ? Convert.ToInt32(cfg["windowHeight"]) : 840;

                using (var dlg = new FirstRunDialog(appIcon, mode, w, h))
                {
                    if (dlg.ShowDialog() == DialogResult.OK)
                    {
                        cfg["windowMode"] = dlg.SelectedMode;
                        cfg["windowWidth"] = dlg.SelectedWidth;
                        cfg["windowHeight"] = dlg.SelectedHeight;
                        cfg["firstRunDone"] = true;
                    }
                    else
                    {
                        cfg["windowMode"] = "phone";
                        cfg["windowWidth"] = 430;
                        cfg["windowHeight"] = 840;
                        cfg["firstRunDone"] = true;
                    }
                }

                string tmp = _configPath + ".tmp";
                File.WriteAllText(tmp, ser.Serialize(cfg));
                if (File.Exists(_configPath)) File.Delete(_configPath);
                File.Move(tmp, _configPath);
            }
            catch { }
        }

        private static int ReadPortFromConfig(string configPath)
        {
            try
            {
                if (File.Exists(configPath))
                {
                    string text = File.ReadAllText(configPath);
                    Match m = Regex.Match(text, "\"port\"\\s*:\\s*(\\d+)");
                    int parsed;
                    if (m.Success && int.TryParse(m.Groups[1].Value, out parsed) && parsed > 0 && parsed < 65536)
                    {
                        return parsed;
                    }
                }
            }
            catch { }
            return 3842;
        }

        private void ListenForReopenSignal()
        {
            while (!_exiting)
            {
                try
                {
                    if (_openSignal.WaitOne(500) && !_exiting)
                    {
                        EnsureServerAndOpenWindow(true);
                    }
                }
                catch
                {
                    break;
                }
            }
        }

        private bool IsServerHealthy()
        {
            try
            {
                var req = (HttpWebRequest)WebRequest.Create(_url + "/api/health");
                req.Method = "GET";
                req.Timeout = 500;
                req.ReadWriteTimeout = 500;
                using (var resp = (HttpWebResponse)req.GetResponse())
                {
                    return resp.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private bool StartServerIfNeeded()
        {
            if (IsServerHealthy()) return true;

            try
            {
                var psi = new ProcessStartInfo
                {
                    FileName = "node",
                    Arguments = "\"" + _serverJs + "\"",
                    WorkingDirectory = _appDir,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                _serverProcess = Process.Start(psi);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Nie udało się uruchomić Node.js (server.js).\n\nSzczegóły: " + ex.Message,
                    "Yamaha MusicCast Control",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return false;
            }

            for (int i = 0; i < 20; i++)
            {
                if (IsServerHealthy()) return true;
                Thread.Sleep(200);
            }
            return IsServerHealthy();
        }

        private string BuildBrowserWindowArgs()
        {
            string mode = "phone";
            int width = 430;
            int height = 840;
            try
            {
                if (File.Exists(_configPath))
                {
                    string text = File.ReadAllText(_configPath);
                    Match mMode = Regex.Match(text, "\"windowMode\"\\s*:\\s*\"([^\"]+)\"");
                    if (mMode.Success) mode = mMode.Groups[1].Value.Trim().ToLowerInvariant();
                    Match mW = Regex.Match(text, "\"windowWidth\"\\s*:\\s*(\\d+)");
                    int w;
                    if (mW.Success && int.TryParse(mW.Groups[1].Value, out w) && w >= 320 && w <= 3840) width = w;
                    Match mH = Regex.Match(text, "\"windowHeight\"\\s*:\\s*(\\d+)");
                    int h;
                    if (mH.Success && int.TryParse(mH.Groups[1].Value, out h) && h >= 420 && h <= 2160) height = h;
                }
            }
            catch { }

            string profileDir = Path.Combine(_appDir, ".app-profile");
            string baseArgs = "--app=" + _url + " --user-data-dir=\"" + profileDir + "\" --no-first-run --disable-sync";

            if (mode == "fullscreen") return baseArgs + " --start-fullscreen";
            if (mode == "maximized") return baseArgs + " --start-maximized";
            if (mode == "phone") return baseArgs + " --window-size=430,840";
            return baseArgs + " --window-size=" + width + "," + height;
        }

        private void EnsureServerAndOpenWindow(bool appWindowMode)
        {
            if (!StartServerIfNeeded()) return;

            if (appWindowMode)
            {
                string browser = FindAppBrowser();
                if (!string.IsNullOrEmpty(browser))
                {
                    try
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = browser,
                            Arguments = BuildBrowserWindowArgs(),
                            UseShellExecute = false
                        });
                        return;
                    }
                    catch { }
                }
            }

            try
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = _url,
                    UseShellExecute = true
                });
            }
            catch { }
        }

        private static string FindAppBrowser()
        {
            string[] candidates =
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
            };
            foreach (string path in candidates)
            {
                if (File.Exists(path)) return path;
            }
            return null;
        }

        private void OpenFolder()
        {
            try
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "explorer.exe",
                    Arguments = "\"" + _appDir + "\"",
                    UseShellExecute = true
                });
            }
            catch { }
        }

        private void StopServerProcesses()
        {
            try
            {
                if (_serverProcess != null && !_serverProcess.HasExited)
                {
                    _serverProcess.Kill();
                }
            }
            catch { }

            try
            {
                string query = "SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'node.exe'";
                using (var searcher = new ManagementObjectSearcher(query))
                using (var results = searcher.Get())
                {
                    foreach (ManagementObject obj in results)
                    {
                        string cmd = Convert.ToString(obj["CommandLine"]) ?? "";
                        if (cmd.IndexOf(_serverJs, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            int pid = Convert.ToInt32(obj["ProcessId"]);
                            try { Process.GetProcessById(pid).Kill(); } catch { }
                        }
                    }
                }
            }
            catch { }
        }

        private void ShutdownAll()
        {
            _exiting = true;
            try { _openSignal.Set(); } catch { }
            StopServerProcesses();
            if (_trayIcon != null)
            {
                _trayIcon.Visible = false;
                _trayIcon.Dispose();
            }
            ExitThread();
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            bool createdNew;
            using (var mutex = new Mutex(true, "YamahaMusicCastControl_SingleInstance_v1", out createdNew))
            using (var openSignal = new EventWaitHandle(false, EventResetMode.AutoReset, "YamahaMusicCastControl_OpenEvent_v1"))
            {
                if (!createdNew)
                {
                    try { openSignal.Set(); } catch { }
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new TrayAppContext(openSignal));
            }
        }
    }
}
