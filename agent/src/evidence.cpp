// Procesos, módulos del juego (CMLauncher.exe) y capturas, solo mientras hay una sesión abierta. Lo pendiente queda en una cola local y se sube aunque la sesión ya haya
// cerrado, pero no se recopila nada nuevo. Sin leer memoria, sin inyectar y sin hooks: solo APIs de consulta.
// Captura con el juego al frente: Desktop Duplication y, si falla, BitBlt de la pantalla. Con el juego detrás de otra ventana, solo la
// ventana del juego con Windows Graphics Capture (docs/bitacora/2026-11-28-anticheat-administrador-y-capturas). BitBlt de la ventana
// queda prohibido: devuelve imágenes congeladas (docs/bitacora/2026-10-30-anticheat-captura).
#include "core.h"
#include "obf.h"
#include <bcrypt.h>
#include <d3d11.h>
#include <dwmapi.h>
#include <dxgi1_2.h>
#include <windows.graphics.capture.interop.h>
#include <windows.graphics.directx.direct3d11.interop.h>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Graphics.Capture.h>
#include <winrt/Windows.Graphics.DirectX.Direct3D11.h>
#include <winrt/Windows.Security.Authorization.AppCapabilityAccess.h>
#include <mscat.h>
#include <softpub.h>
#include <tlhelp32.h>
#include <wincrypt.h>
#include <wintrust.h>
#include <algorithm>
#include <cstdio>
#include <fstream>
#include <atomic>
#include <map>
#include <mutex>
#include <random>
#include <set>
#include <vector>

#pragma comment(lib, "bcrypt")
#pragma comment(lib, "d3d11")
#pragma comment(lib, "dwmapi")
#pragma comment(lib, "dxgi")
#pragma comment(lib, "windowsapp")
#pragma comment(lib, "wintrust")

namespace {
// La lista de módulos del juego negada por Windows, para GameScan (señal 4 del EAC).
std::atomic<DWORD> g_denPid{0};
std::atomic<int> g_denCount{0};
struct Proc { DWORD pid; std::wstring name, path, sha, sig, pub, note; std::string started, detail; };
struct FileInfo { std::wstring sha, sig, pub, note; };

std::mutex g_mu;
std::wstring g_session, g_api;
std::vector<std::wstring> g_requests;
int g_min = 180, g_max = 300;
EvidenceOptions g_opt;
HANDLE g_quit = nullptr;
std::mt19937 g_rng{std::random_device{}()};
int g_seq = 0;
bool g_keySent = false;

std::wstring Iso(const FILETIME& f) {
    SYSTEMTIME t;
    FileTimeToSystemTime(&f, &t);
    wchar_t b[32];
    swprintf_s(b, L"%04d-%02d-%02dT%02d:%02d:%02dZ", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond);
    return b;
}
std::wstring NowIso() {
    FILETIME f;
    GetSystemTimeAsFileTime(&f);
    return Iso(f);
}

std::wstring Hex(const BYTE* b, size_t n) {
    std::wstring s;
    wchar_t x[3];
    for (size_t i = 0; i < n; i++) { swprintf_s(x, L"%02x", b[i]); s += x; }
    return s;
}

// Hash incremental. Recibe un lector que llena el buffer; devuelve vacío si falla.
template <class Read>
std::wstring Sha256(Read read) {
    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_HASH_HANDLE h = nullptr;
    if (BCryptOpenAlgorithmProvider(&alg, BCRYPT_SHA256_ALGORITHM, nullptr, 0) != 0) return {};
    BYTE out[32];
    std::vector<BYTE> buf(1 << 16);
    std::wstring res;
    if (BCryptCreateHash(alg, &h, nullptr, 0, nullptr, 0, 0) == 0) {
        bool ok = true;
        for (;;) {
            DWORD n = read(buf.data(), (DWORD)buf.size());
            if (n == 0) break;
            if (BCryptHashData(h, buf.data(), n, 0) != 0) { ok = false; break; }
        }
        if (ok && BCryptFinishHash(h, out, 32, 0) == 0) res = Hex(out, 32);
        BCryptDestroyHash(h);
    }
    BCryptCloseAlgorithmProvider(alg, 0);
    return res;
}

// Firma incrustada, editor y pertenencia a un catálogo de Windows. Sin red: solo lo que ya esté en caché.
void CheckSignature(const std::wstring& path, FileInfo& out) {
    WINTRUST_FILE_INFO fi{sizeof(fi)};
    fi.pcwszFilePath = path.c_str();
    WINTRUST_DATA wd{sizeof(wd)};
    wd.dwUIChoice = WTD_UI_NONE;
    wd.fdwRevocationChecks = WTD_REVOKE_NONE;
    wd.dwUnionChoice = WTD_CHOICE_FILE;
    wd.pFile = &fi;
    wd.dwStateAction = WTD_STATEACTION_VERIFY;
    wd.dwProvFlags = WTD_CACHE_ONLY_URL_RETRIEVAL;
    GUID action = WINTRUST_ACTION_GENERIC_VERIFY_V2;
    LONG r = WinVerifyTrust((HWND)INVALID_HANDLE_VALUE, &action, &wd);
    if (r == ERROR_SUCCESS) out.sig = L"valid";
    else if (r == TRUST_E_NOSIGNATURE || r == TRUST_E_SUBJECT_FORM_UNKNOWN || r == TRUST_E_PROVIDER_UNKNOWN) out.sig = L"unsigned";
    else if (r == TRUST_E_BAD_DIGEST || r == CERT_E_REVOKED || r == TRUST_E_EXPLICIT_DISTRUST) out.sig = L"invalid";
    else out.sig = L"unknown";
    if (wd.hWVTStateData) {
        if (auto* prov = WTHelperProvDataFromStateData(wd.hWVTStateData))
            if (auto* signer = WTHelperGetProvSignerFromChain(prov, 0, FALSE, 0))
                if (signer->pasCertChain && signer->csCertChain > 0) {
                    wchar_t name[200] = L"";
                    CertGetNameStringW(signer->pasCertChain[0].pCert, CERT_NAME_SIMPLE_DISPLAY_TYPE, 0, nullptr, name, 200);
                    out.pub = name;
                }
    }
    wd.dwStateAction = WTD_STATEACTION_CLOSE;
    WinVerifyTrust((HWND)INVALID_HANDLE_VALUE, &action, &wd);

    // Muchos archivos de Windows no se firman por dentro sino en un catálogo. Eso no es "sin firma".
    if (out.sig == L"unsigned") {
        HANDLE f = CreateFileW(path.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING, 0, nullptr);
        HCATADMIN cat = nullptr;
        if (f != INVALID_HANDLE_VALUE && CryptCATAdminAcquireContext(&cat, nullptr, 0)) {
            BYTE hash[64];
            DWORD n = sizeof(hash);
            if (CryptCATAdminCalcHashFromFileHandle(f, &n, hash, 0)) {
                if (HCATINFO info = CryptCATAdminEnumCatalogFromHash(cat, hash, n, 0, nullptr)) {
                    out.sig = L"unknown";
                    out.note = L"catalog_member";
                    CryptCATAdminReleaseCatalogContext(cat, info, 0);
                }
            }
            CryptCATAdminReleaseContext(cat, 0);
        }
        if (f != INVALID_HANDLE_VALUE) CloseHandle(f);
    }
}

std::map<std::wstring, FileInfo> g_files;

FileInfo InspectFile(const std::wstring& path) {
    auto it = g_files.find(path);
    if (it != g_files.end()) return it->second;
    FileInfo fi;
    HANDLE f = CreateFileW(path.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING, FILE_FLAG_SEQUENTIAL_SCAN, nullptr);
    if (f == INVALID_HANDLE_VALUE) {
        fi.note = L"file_unreadable";
    } else {
        LARGE_INTEGER size{};
        GetFileSizeEx(f, &size);
        if (size.QuadPart > 128LL * 1024 * 1024) {
            fi.note = L"file_too_large";
        } else {
            fi.sha = Sha256([&](BYTE* b, DWORD n) { DWORD r = 0; return ReadFile(f, b, n, &r, nullptr) ? r : 0; });
        }
        CloseHandle(f);
        CheckSignature(path, fi);
    }
    g_files[path] = fi;
    return fi;
}

// La carpeta del usuario puede llevar su nombre real: se reemplaza.
std::wstring MaskPath(const std::wstring& path) {
    wchar_t home[MAX_PATH];
    DWORD n = GetEnvironmentVariableW(L"USERPROFILE", home, MAX_PATH);
    if (n > 0 && n < MAX_PATH && _wcsnicmp(path.c_str(), home, n) == 0) return L"%USERPROFILE%" + path.substr(n);
    return path;
}

std::map<std::wstring, Proc> Snapshot() {
    std::map<std::wstring, Proc> out;
    HANDLE snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snap == INVALID_HANDLE_VALUE) return out;
    PROCESSENTRY32W e{};
    e.dwSize = sizeof(e);
    for (BOOL ok = Process32FirstW(snap, &e); ok; ok = Process32NextW(snap, &e)) {
        Proc p;
        p.pid = e.th32ProcessID;
        p.name = e.szExeFile;
        std::wstring key = std::to_wstring(p.pid) + L"-";
        if (HANDLE h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, p.pid)) {
            wchar_t path[1024];
            DWORD n = 1024;
            if (QueryFullProcessImageNameW(h, 0, path, &n)) p.path = path;
            FILETIME c, x, k, u;
            if (GetProcessTimes(h, &c, &x, &k, &u)) {
                std::wstring iso = Iso(c);
                for (wchar_t ch : iso) p.started += (char)ch;  // Solo dígitos y signos ASCII
                ULARGE_INTEGER t{c.dwLowDateTime, c.dwHighDateTime};
                key += std::to_wstring(t.QuadPart);
            }
            CloseHandle(h);
        }
        if (p.path.empty()) p.note = L"access_denied";  // Un dato que falta no es indicio de nada
        if (p.started.empty()) key += p.name;
        out.emplace(key, std::move(p));
    }
    CloseHandle(snap);
    return out;
}

std::wstring Spool() {
    std::wstring d = DataDir() + L"\\spool";
    CreateDirectoryW(d.c_str(), nullptr);
    return d;
}

std::wstring NewId() {
    GUID g;
    (void)CoCreateGuid(&g);
    wchar_t b[40];
    swprintf_s(b, L"%08lx%04x%04x%02x%02x%02x%02x%02x%02x%02x%02x", g.Data1, g.Data2, g.Data3, g.Data4[0], g.Data4[1], g.Data4[2], g.Data4[3], g.Data4[4], g.Data4[5], g.Data4[6], g.Data4[7]);
    return b;
}

void WriteFileAll(const std::wstring& path, const void* data, size_t n) {
    std::wstring tmp = path + L".tmp";
    {
        std::ofstream f(tmp, std::ios::binary | std::ios::trunc);
        f.write((const char*)data, (std::streamsize)n);
    }
    MoveFileExW(tmp.c_str(), path.c_str(), MOVEFILE_REPLACE_EXISTING);  // Sin archivos a medias tras un corte
}

std::string ReadAll(const std::wstring& path) {
    std::ifstream f(path, std::ios::binary);
    return std::string((std::istreambuf_iterator<char>(f)), {});
}

void Field(std::string& j, const char* k, const std::wstring& v) {
    if (v.empty()) return;
    j += ",\"";
    j += k;
    j += "\":\"" + JsonEscape(v) + "\"";
}

// ---------- firma y cadena ----------
// Clave P-256 propia del equipo, cifrada con DPAPI. Prueba qué equipo firmó y que nada cambió después, no que sea verdad:
// el equipo es del jugador.
std::string B64(const BYTE* b, DWORD n) {
    DWORD len = 0;
    CryptBinaryToStringA(b, n, CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF, nullptr, &len);
    std::string s(len, '\0');
    CryptBinaryToStringA(b, n, CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF, s.data(), &len);
    s.resize(len);
    return s;
}

std::string LoadOrCreateKey() {
    std::string blob = LoadSecret(L"devicekey");
    if (!blob.empty()) return blob;
    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_KEY_HANDLE key = nullptr;
    if (BCryptOpenAlgorithmProvider(&alg, BCRYPT_ECDSA_P256_ALGORITHM, nullptr, 0) != 0) return {};
    if (BCryptGenerateKeyPair(alg, &key, 256, 0) == 0 && BCryptFinalizeKeyPair(key, 0) == 0) {
        ULONG n = 0;
        BCryptExportKey(key, nullptr, BCRYPT_ECCPRIVATE_BLOB, nullptr, 0, &n, 0);
        blob.resize(n);
        if (BCryptExportKey(key, nullptr, BCRYPT_ECCPRIVATE_BLOB, (PUCHAR)blob.data(), n, &n, 0) == 0) SaveSecret(L"devicekey", blob);
        else blob.clear();
    }
    if (key) BCryptDestroyKey(key);
    BCryptCloseAlgorithmProvider(alg, 0);
    return blob;
}

// Formato "raw": 04 + X + Y.
std::string PublicKeyB64() {
    std::string blob = LoadOrCreateKey();
    if (blob.size() < sizeof(BCRYPT_ECCKEY_BLOB) + 64) return {};
    std::string raw(1, '\x04');
    raw.append(blob, sizeof(BCRYPT_ECCKEY_BLOB), 64);
    return B64((const BYTE*)raw.data(), (DWORD)raw.size());
}

std::string Sign(const std::string& text) {
    std::string blob = LoadOrCreateKey();
    if (blob.empty()) return {};
    std::wstring wide = Sha256([&, off = (size_t)0](BYTE* b, DWORD n) mutable {
        DWORD c = (DWORD)std::min<size_t>(n, text.size() - off);
        memcpy(b, text.data() + off, c);
        off += c;
        return c;
    });
    BYTE hash[32];
    for (int i = 0; i < 32; i++) hash[i] = (BYTE)wcstoul(wide.substr((size_t)i * 2, 2).c_str(), nullptr, 16);
    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_KEY_HANDLE key = nullptr;
    std::string out;
    if (BCryptOpenAlgorithmProvider(&alg, BCRYPT_ECDSA_P256_ALGORITHM, nullptr, 0) != 0) return {};
    if (BCryptImportKeyPair(alg, nullptr, BCRYPT_ECCPRIVATE_BLOB, &key, (PUCHAR)blob.data(), (ULONG)blob.size(), 0) == 0) {
        BYTE sig[64];
        ULONG n = 0;
        if (BCryptSignHash(key, nullptr, hash, 32, sig, 64, &n, 0) == 0) out = B64(sig, n);  // r + s, como lo verifica WebCrypto
        BCryptDestroyKey(key);
    }
    BCryptCloseAlgorithmProvider(alg, 0);
    return out;
}

std::wstring ShaOf(const void* data, size_t size) {
    const BYTE* p = (const BYTE*)data;
    return Sha256([=, off = (size_t)0](BYTE* b, DWORD n) mutable {
        DWORD c = (DWORD)std::min<size_t>(n, size - off);
        memcpy(b, p + off, c);
        off += c;
        return c;
    });
}

// Agrega una entrada a la cadena de la sesión y deja al lado del archivo lo que hay que enviar. El estado va a disco: sobrevive un reinicio.
void ChainItem(const std::wstring& session, const wchar_t* kind, const std::wstring& itemSha, const std::wstring& id) {
    std::wstring state = Spool() + L"\\" + session + L".chain";
    std::string saved = ReadAll(state);
    int seq = 0;
    std::string prev(64, '0');
    if (saved.size() > 65) {
        size_t sp = saved.find(' ');
        seq = atoi(saved.c_str());
        prev = saved.substr(sp + 1, 64);
    }
    seq++;
    std::string entry = "v1|" + JsonEscape(session) + "|" + std::to_string(seq) + "|" + JsonEscape(kind) + "|" + JsonEscape(itemSha) + "|" + prev + "|" + JsonEscape(NowIso());
    std::string sig = Sign(entry);
    if (sig.empty()) { Log(L"no se pudo firmar la evidencia"); return; }
    std::wstring entryHash = ShaOf(entry.data(), entry.size());
    std::string next = std::to_string(seq) + " " + JsonEscape(entryHash);
    WriteFileAll(state, next.data(), next.size());
    std::string hdr = entry + "\n" + sig;
    WriteFileAll(Spool() + L"\\" + id + L".hdr", hdr.data(), hdr.size());
}

void QueueProcesses(const std::wstring& session, const std::vector<std::pair<const wchar_t*, Proc>>& evs) {
    const std::wstring now = NowIso();
    for (size_t i = 0; i < evs.size(); i += 400) {
        std::string body = "{\"session_id\":\"" + JsonEscape(session) + "\",\"events\":[";
        for (size_t k = i; k < std::min(evs.size(), i + 400); k++) {
            const Proc& p = evs[k].second;
            if (k > i) body += ",";
            std::wstring id = std::wstring(evs[k].first) + L"-" + std::to_wstring(p.pid) + L"-" + std::to_wstring(++g_seq) + L"-" + NewId().substr(0, 12);
            body += "{\"client_id\":\"" + JsonEscape(id) + "\",\"kind\":\"" + JsonEscape(evs[k].first) + "\",\"pid\":" + std::to_string(p.pid);
            Field(body, "name", p.name.substr(0, 260));
            Field(body, "path", MaskPath(p.path).substr(0, 1024));
            Field(body, "sha256", p.sha);
            Field(body, "signature", p.sig);
            Field(body, "publisher", p.pub);
            Field(body, "note", p.note);
            if (!p.detail.empty()) body += ",\"detail\":" + p.detail;  // Objeto JSON ya armado (replanteo 157)
            if (!p.started.empty()) body += ",\"started_at\":\"" + p.started + "\"";
            Field(body, "observed_at", now);
            body += "}";
        }
        body += "]}";
        std::wstring file = NewId();
        ChainItem(session, L"processes", ShaOf(body.data(), body.size()), file);
        WriteFileAll(Spool() + L"\\" + file + L".proc", body.data(), body.size());
    }
}

// Módulos (DLL) cargados en el juego, por ruta. Toolhelp es una API de consulta: no inyecta nada. Si Windows no deja
// (juego elevado, o protegido por el EAC de ClientMod), vuelve vacío y `denied` en true.
std::map<std::wstring, Proc> Modules(DWORD pid, bool& denied) {
    std::map<std::wstring, Proc> out;
    denied = false;
    HANDLE snap = INVALID_HANDLE_VALUE;
    for (int i = 0; i < 3 && snap == INVALID_HANDLE_VALUE; i++) {
        snap = CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid);
        if (snap == INVALID_HANDLE_VALUE && GetLastError() != ERROR_BAD_LENGTH) break;  // ERROR_BAD_LENGTH: el juego cargaba algo, se reintenta
    }
    if (snap == INVALID_HANDLE_VALUE) { denied = GetLastError() == ERROR_ACCESS_DENIED || GetLastError() == ERROR_PARTIAL_COPY; return out; }
    MODULEENTRY32W m{};
    m.dwSize = sizeof(m);
    for (BOOL ok = Module32FirstW(snap, &m); ok; ok = Module32NextW(snap, &m)) {
        Proc p;
        p.pid = pid;
        p.name = m.szModule;
        p.path = m.szExePath;
        std::wstring key = p.path;
        std::transform(key.begin(), key.end(), key.begin(), ::towlower);
        out.emplace(key, std::move(p));
    }
    CloseHandle(snap);
    return out;
}

void Enrich(Proc& p) {
    if (p.path.empty()) return;
    FileInfo fi = InspectFile(p.path);
    p.sha = fi.sha;
    p.sig = fi.sig;
    p.pub = fi.pub;
    if (!fi.note.empty()) p.note = fi.note;
    if (WaitForSingleObject(g_quit, 5) == WAIT_OBJECT_0) return;  // No acaparar el disco ni la CPU
}

// ---------- captura ----------
struct Shot { std::vector<BYTE> jpeg; int w = 0, h = 0; const wchar_t* method = L""; };

bool LooksBlack(const BYTE* px, int w, int h, int stride) {
    long long sum = 0, n = 0;
    for (int y = 0; y < h; y += std::max(1, h / 100))
        for (int x = 0; x < w; x += std::max(1, w / 100)) {
            const BYTE* p = px + (long long)y * stride + (long long)x * 4;
            sum += (p[0] + p[1] + p[2]) / 3;
            n++;
        }
    return n == 0 || sum / n < 3;
}

template <class T> void Rel(T*& p) { if (p) { p->Release(); p = nullptr; } }

bool GrabDuplication(RECT rc, Shot& out) {
    ID3D11Device* dev = nullptr; ID3D11DeviceContext* ctx = nullptr; IDXGIDevice* dx = nullptr; IDXGIAdapter* ad = nullptr; IDXGIOutput* o = nullptr;
    IDXGIOutput1* o1 = nullptr; IDXGIOutputDuplication* dup = nullptr; IDXGIResource* res = nullptr; ID3D11Texture2D* tex = nullptr; ID3D11Texture2D* st = nullptr;
    bool ok = false, acquired = false;
    if (SUCCEEDED(D3D11CreateDevice(nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, 0, nullptr, 0, D3D11_SDK_VERSION, &dev, nullptr, &ctx)) &&
        SUCCEEDED(dev->QueryInterface(IID_PPV_ARGS(&dx))) && SUCCEEDED(dx->GetAdapter(&ad)) && SUCCEEDED(ad->EnumOutputs(0, &o)) &&
        SUCCEEDED(o->QueryInterface(IID_PPV_ARGS(&o1))) && SUCCEEDED(o1->DuplicateOutput(dev, &dup))) {
        // El primer cuadro puede venir vacío: LastPresentTime en 0 significa que no hay imagen nueva.
        for (int i = 0; i < 8 && !acquired; i++) {
            DXGI_OUTDUPL_FRAME_INFO info{};
            HRESULT hr = dup->AcquireNextFrame(250, &info, &res);
            if (hr == DXGI_ERROR_WAIT_TIMEOUT) continue;
            if (FAILED(hr)) break;
            if (info.LastPresentTime.QuadPart != 0) { acquired = true; break; }
            Rel(res);
            dup->ReleaseFrame();
        }
        if (acquired && SUCCEEDED(res->QueryInterface(IID_PPV_ARGS(&tex)))) {
            D3D11_TEXTURE2D_DESC d{};
            tex->GetDesc(&d);
            D3D11_TEXTURE2D_DESC s = d;
            s.MipLevels = s.ArraySize = 1;
            s.SampleDesc = {1, 0};
            s.Usage = D3D11_USAGE_STAGING;
            s.BindFlags = 0;
            s.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
            s.MiscFlags = 0;
            D3D11_MAPPED_SUBRESOURCE m{};
            if (SUCCEEDED(dev->CreateTexture2D(&s, nullptr, &st))) {
                ctx->CopyResource(st, tex);
                if (SUCCEEDED(ctx->Map(st, 0, D3D11_MAP_READ, 0, &m))) {
                    int x0 = std::clamp<int>(rc.left, 0, (int)d.Width), y0 = std::clamp<int>(rc.top, 0, (int)d.Height);
                    int w = std::min<int>(rc.right, (int)d.Width) - x0, h = std::min<int>(rc.bottom, (int)d.Height) - y0;
                    const BYTE* px = (const BYTE*)m.pData + (long long)y0 * m.RowPitch + (long long)x0 * 4;
                    if (w > 0 && h > 0 && !LooksBlack(px, w, h, (int)m.RowPitch) && UiEncodeJpeg(px, w, h, (int)m.RowPitch, 60, out.jpeg, &out.w, &out.h)) {
                        out.method = L"desktop_duplication"; ok = true;
                    }
                    ctx->Unmap(st, 0);
                }
            }
        }
    }
    if (acquired) dup->ReleaseFrame();
    Rel(st); Rel(tex); Rel(res); Rel(dup); Rel(o1); Rel(o); Rel(ad); Rel(dx); Rel(ctx); Rel(dev);
    return ok;
}

bool GrabScreen(RECT rc, Shot& out) {
    int w = rc.right - rc.left, h = rc.bottom - rc.top;
    if (w <= 0 || h <= 0) return false;
    HDC screen = GetDC(nullptr);
    HDC mem = CreateCompatibleDC(screen);
    BITMAPINFO bi{};
    bi.bmiHeader = {sizeof(BITMAPINFOHEADER), w, -h, 1, 32, BI_RGB};
    void* bits = nullptr;
    HBITMAP bmp = CreateDIBSection(mem, &bi, DIB_RGB_COLORS, &bits, nullptr, 0);
    bool ok = false;
    if (bmp) {
        HGDIOBJ old = SelectObject(mem, bmp);
        if (BitBlt(mem, 0, 0, w, h, screen, rc.left, rc.top, SRCCOPY) && !LooksBlack((BYTE*)bits, w, h, w * 4) && UiEncodeJpeg((BYTE*)bits, w, h, w * 4, 60, out.jpeg, &out.w, &out.h)) {
            out.method = L"bitblt_screen"; ok = true;
        }
        SelectObject(mem, old);
        DeleteObject(bmp);
    }
    DeleteDC(mem);
    ReleaseDC(nullptr, screen);
    return ok;
}

// Solo la ventana del juego, aunque esté detrás de otra: Windows Graphics Capture le pide la imagen al compositor, no a la pantalla.
// Sin el cursor y, en Windows 11, sin el borde amarillo. Recorta el área del cliente (sin la barra de título).
bool GrabWindow(HWND hwnd, Shot& out) {
    namespace wgc = winrt::Windows::Graphics::Capture;
    namespace wdx = winrt::Windows::Graphics::DirectX;
    static thread_local bool apartment = false;
    if (!apartment) {
        try { winrt::init_apartment(winrt::apartment_type::multi_threaded); } catch (...) {}
        apartment = true;
    }
    bool ok = false;
    try {
        if (!wgc::GraphicsCaptureSession::IsSupported()) return false;
        static bool borderless = [] {
            try {
                return wgc::GraphicsCaptureAccess::RequestAccessAsync(wgc::GraphicsCaptureAccessKind::Borderless).get() ==
                       winrt::Windows::Security::Authorization::AppCapabilityAccess::AppCapabilityAccessStatus::Allowed;
            } catch (...) { return false; }
        }();
        winrt::com_ptr<ID3D11Device> dev;
        winrt::com_ptr<ID3D11DeviceContext> ctx;
        if (FAILED(D3D11CreateDevice(nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, D3D11_CREATE_DEVICE_BGRA_SUPPORT, nullptr, 0, D3D11_SDK_VERSION, dev.put(), nullptr, ctx.put())))
            return false;
        winrt::com_ptr<::IInspectable> insp;
        if (FAILED(CreateDirect3D11DeviceFromDXGIDevice(dev.as<IDXGIDevice>().get(), insp.put()))) return false;
        auto device = insp.as<wdx::Direct3D11::IDirect3DDevice>();
        auto interop = winrt::get_activation_factory<wgc::GraphicsCaptureItem, IGraphicsCaptureItemInterop>();
        wgc::GraphicsCaptureItem item{nullptr};
        if (FAILED(interop->CreateForWindow(hwnd, winrt::guid_of<wgc::GraphicsCaptureItem>(), winrt::put_abi(item))) || !item) return false;
        auto pool = wgc::Direct3D11CaptureFramePool::CreateFreeThreaded(device, wdx::DirectXPixelFormat::B8G8R8A8UIntNormalized, 1, item.Size());
        auto session = pool.CreateCaptureSession(item);
        try { session.IsCursorCaptureEnabled(false); } catch (...) {}
        if (borderless) try { session.IsBorderRequired(false); } catch (...) {}
        session.StartCapture();
        wgc::Direct3D11CaptureFrame frame{nullptr};
        for (int i = 0; i < 40 && !frame; i++) {
            frame = pool.TryGetNextFrame();
            if (!frame) Sleep(25);
        }
        if (frame) {
            winrt::com_ptr<ID3D11Texture2D> tex;
            auto access = frame.Surface().as<::Windows::Graphics::DirectX::Direct3D11::IDirect3DDxgiInterfaceAccess>();
            if (SUCCEEDED(access->GetInterface(IID_PPV_ARGS(tex.put())))) {
                D3D11_TEXTURE2D_DESC d{};
                tex->GetDesc(&d);
                D3D11_TEXTURE2D_DESC s = d;
                s.MipLevels = s.ArraySize = 1;
                s.SampleDesc = {1, 0};
                s.Usage = D3D11_USAGE_STAGING;
                s.BindFlags = 0;
                s.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
                s.MiscFlags = 0;
                winrt::com_ptr<ID3D11Texture2D> st;
                D3D11_MAPPED_SUBRESOURCE m{};
                if (SUCCEEDED(dev->CreateTexture2D(&s, nullptr, st.put()))) {
                    ctx->CopyResource(st.get(), tex.get());
                    if (SUCCEEDED(ctx->Map(st.get(), 0, D3D11_MAP_READ, 0, &m))) {
                        // El cuadro empieza en el borde visible de la ventana (DWMWA_EXTENDED_FRAME_BOUNDS); el cliente, donde dice ClientToScreen.
                        RECT frameRc{}, client{};
                        POINT origin{0, 0};
                        int x0 = 0, y0 = 0, w = (int)d.Width, h = (int)d.Height;
                        if (SUCCEEDED(DwmGetWindowAttribute(hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, &frameRc, sizeof(frameRc))) && GetClientRect(hwnd, &client) && ClientToScreen(hwnd, &origin)) {
                            x0 = std::clamp<int>(origin.x - frameRc.left, 0, (int)d.Width);
                            y0 = std::clamp<int>(origin.y - frameRc.top, 0, (int)d.Height);
                            w = std::min<int>(client.right, (int)d.Width - x0);
                            h = std::min<int>(client.bottom, (int)d.Height - y0);
                        }
                        const BYTE* px = (const BYTE*)m.pData + (long long)y0 * m.RowPitch + (long long)x0 * 4;
                        if (w > 0 && h > 0 && !LooksBlack(px, w, h, (int)m.RowPitch) && UiEncodeJpeg(px, w, h, (int)m.RowPitch, 60, out.jpeg, &out.w, &out.h)) {
                            out.method = L"window_capture";
                            ok = true;
                        }
                        ctx->Unmap(st.get(), 0);
                    }
                }
            }
            frame.Close();
        }
        session.Close();
        pool.Close();
    } catch (...) {
        return false;
    }
    return ok;
}

enum class CapResult { Ok, NoGame, Minimized, Failed };

// La ventana de juego de un proceso: la visible más grande. Una minimizada tiene el cliente en 0: iconic dice si hay alguna.
struct GameWin { HWND hwnd = nullptr; LONG area = 0; bool iconic = false; };
GameWin GameWindowOf(DWORD pid) {
    struct Find { DWORD pid; GameWin best; } f{pid, {}};
    if (!pid) return f.best;
    EnumWindows([](HWND h, LPARAM l) -> BOOL {
        auto* f = (Find*)l;
        DWORD p = 0;
        GetWindowThreadProcessId(h, &p);
        if (p != f->pid || !IsWindowVisible(h) || GetWindow(h, GW_OWNER)) return TRUE;
        RECT r{};
        if (IsIconic(h)) f->best.iconic = true;
        else if (GetClientRect(h, &r) && r.right * r.bottom > f->best.area) { f->best.hwnd = h; f->best.area = r.right * r.bottom; }
        return TRUE;
    }, (LPARAM)&f);
    return f.best;
}

std::wstring BaseName(const std::wstring& path) { return path.substr(path.find_last_of(L'\\') + 1); }

// Con el juego al frente, todo el monitor donde está (así salen los overlays externos, Kyan, 2026-11-27). Detrás de otra ventana, solo
// la del juego: no se captura el escritorio ni lo que el jugador tiene abierto. Minimizado no hay nada que capturar.
// Al frente se mira por proceso: cualquier ventana del juego, no solo la más grande. why dice por qué no se pudo, para el log.
CapResult Capture(Shot& out, std::wstring& why) {
    HWND w = nullptr;
    bool front = false;
    HWND fg = GetForegroundWindow();
    DWORD fgPid = 0;
    if (fg) GetWindowThreadProcessId(fg, &fgPid);
    if (!g_opt.gameTitle.empty()) {  // Solo en la versión de pruebas
        w = FindWindowW(nullptr, g_opt.gameTitle.c_str());
        front = w && (g_opt.ignoreForeground || GetAncestor(fg, GA_ROOT) == w);
        if (w && IsIconic(w)) { why = L"minimizado"; return CapResult::Minimized; }
    } else {
        GameState gs = GameScan();
        if (!gs.pid) { why = L"sin juego"; return CapResult::NoGame; }
        RECT c{};
        if (fg && fgPid == gs.pid && !IsIconic(fg) && GetClientRect(GetAncestor(fg, GA_ROOT), &c) && c.right >= g_opt.minWidth) {
            w = GetAncestor(fg, GA_ROOT);
            front = true;
        } else {
            GameWin gw = GameWindowOf(gs.pid);
            RECT g{};
            bool big = gw.hwnd && GetClientRect(gw.hwnd, &g) && g.right >= g_opt.minWidth;
            if (!big && gw.iconic) { why = L"minimizado"; return CapResult::Minimized; }
            w = gw.hwnd;
            front = g_opt.ignoreForeground;
        }
    }
    RECT c{};
    if (!w || !GetClientRect(w, &c) || c.right < g_opt.minWidth) { why = L"sin la ventana del juego"; return CapResult::NoGame; }
    if (front) {
        MONITORINFO mi{sizeof(mi)};
        if (!GetMonitorInfoW(MonitorFromWindow(w, MONITOR_DEFAULTTONEAREST), &mi)) { why = L"sin monitor"; return CapResult::Failed; }
        RECT rc = mi.rcMonitor;
        // Desktop Duplication usa la salida 0 con coordenadas propias: sirve solo para el monitor principal. En otro, BitBlt de la pantalla.
        if (mi.dwFlags & MONITORINFOF_PRIMARY) {
            RECT local{0, 0, rc.right - rc.left, rc.bottom - rc.top};
            if (GrabDuplication(local, out)) return CapResult::Ok;
        }
        if (GrabScreen(rc, out)) return CapResult::Ok;
        why = L"falló la captura de la pantalla";
        return CapResult::Failed;
    }
    if (GrabWindow(w, out)) return CapResult::Ok;
    std::wstring fgName = fgPid ? BaseName(ProcessPath(fgPid)) : L"";
    why = L"falló la captura de la ventana (al frente: " + (fgName.empty() ? std::wstring(L"?") : fgName) + L")";
    return CapResult::Failed;
}

void QueueShot(const std::wstring& session, const std::wstring& request, const Shot& s) {
    std::wstring id = NewId();
    std::wstring sha = Sha256([&, off = (size_t)0](BYTE* b, DWORD n) mutable {
        DWORD c = (DWORD)std::min<size_t>(n, s.jpeg.size() - off);
        memcpy(b, s.jpeg.data() + off, c);
        off += c;
        return c;
    });
    std::wstring q = L"/api/v1/anticheat/screenshots?session_id=" + session + L"&client_id=" + id + L"&sha256=" + sha + L"&width=" + std::to_wstring(s.w) +
                     L"&height=" + std::to_wstring(s.h) + L"&method=" + s.method + L"&kind=" + (request.empty() ? L"auto" : L"manual") + L"&taken_at=" + NowIso();
    if (!request.empty()) q += L"&request_id=" + request;
    ChainItem(session, L"screenshot", sha, id);
    WriteFileAll(Spool() + L"\\" + id + L".jpg", s.jpeg.data(), s.jpeg.size());
    WriteFileAll(Spool() + L"\\" + id + L".meta", q.data(), q.size() * sizeof(wchar_t));
}

// La clave se registra una vez por vinculación, antes de lo primero que firma (el latido, desde la 157). 409: ya estaba.
bool EnsureKey(const std::wstring& token) {
    if (g_keySent) return true;
    auto k = HttpSend(g_api, OBF(L"/api/v1/anticheat/key").c_str(), "{\"public_key\":\"" + PublicKeyB64() + "\"}", L"application/json", token);
    if (k.status == 204 || k.status == 409) { g_keySent = true; return true; }
    if (k.status != 401 && k.status != 403) Log(L"clave del equipo: la API respondió " + std::to_wstring(k.status));
    return false;
}

std::mutex g_cfgMu;
// Hasta que llegue la configuración remota: los archivos de ClientMod en C:\CSSv34_ClientMod (Kyan, 2026-11-27).
AgentConfig DefaultConfig() {
    AgentConfig c;
    c.files = {OBF(L"CMLauncher.exe"), OBF(L"ClientModEAC.exe"), OBF(L"bin\\clientmod.dll"), OBF(L"bin\\clientmod_client.dll"),
               OBF(L"bin\\clientmod_game.dll"), OBF(L"bin\\clientmod_physics.dll"), OBF(L"bin\\clientmod_vtex.dll"),
               OBF(L"bin_clientmod\\ClientModNetwork.dll")};
    return c;
}
AgentConfig g_cfg = DefaultConfig();
AgentConfig Config() {
    std::lock_guard<std::mutex> l(g_cfgMu);
    return g_cfg;
}

// Hallazgos de detect.cpp como eventos de la sesión, con hash y firma. key evita repetir lo mismo en una sesión.
void QueueFindings(const std::wstring& session, const wchar_t* kind, std::vector<DetectItem> items, std::set<std::wstring>* seen) {
    std::vector<std::pair<const wchar_t*, Proc>> evs;
    for (auto& d : items) {
        if (seen && !seen->insert(std::wstring(kind) + L"|" + d.key).second) continue;
        Proc p;
        p.pid = d.pid;
        p.name = d.name.substr(0, 260);
        p.path = d.path;
        p.note = d.note;
        p.detail = d.detail;
        Enrich(p);
        evs.push_back({kind, p});
    }
    if (!evs.empty()) QueueProcesses(session, evs);
}

// Sube la cola. Sin red o con un error del servidor se conserva; lo que el servidor rechaza se descarta.
void Flush() {
    std::wstring dir = Spool();
    std::vector<std::wstring> names;
    WIN32_FIND_DATAW fd;
    HANDLE h = FindFirstFileW((dir + L"\\*").c_str(), &fd);
    if (h != INVALID_HANDLE_VALUE) {
        do { if (!(fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY)) names.push_back(fd.cFileName); } while (FindNextFileW(h, &fd));
        FindClose(h);
    }
    // Límite de disco: se descarta lo más viejo, y queda registrado.
    if (names.size() > 400) {
        Log(L"cola llena: se descartan archivos viejos");
        for (size_t i = 0; i < names.size() - 400; i++) DeleteFileW((dir + L"\\" + names[i]).c_str());
    }
    std::wstring token = Widen(LoadSecret(L"access"));
    if (token.empty()) return;
    if (!EnsureKey(token)) return;
    int sentProc = 0;
    for (const auto& n : names) {
        if (WaitForSingleObject(g_quit, 0) == WAIT_OBJECT_0) return;
        std::wstring full = dir + L"\\" + n;
        bool proc = n.size() > 5 && n.ends_with(L".proc");
        bool meta = n.size() > 5 && n.ends_with(L".meta");
        if (!proc && !meta) continue;
        HttpResult r;
        std::wstring jpg;
        std::wstring base = full.substr(0, full.size() - 5);
        std::string hdr = ReadAll(base + L".hdr");
        std::wstring extra;
        size_t nl = hdr.find('\n');
        if (nl != std::string::npos) extra = L"X-AC-Entry: " + Widen(hdr.substr(0, nl)) + L"\r\nX-AC-Sig: " + Widen(hdr.substr(nl + 1)) + L"\r\n";
        if (proc) {
            r = HttpSend(g_api, L"/api/v1/anticheat/processes", ReadAll(full), L"application/json", token, extra);
        } else {
            std::string raw = ReadAll(full);
            std::wstring q((const wchar_t*)raw.data(), raw.size() / sizeof(wchar_t));
            jpg = full.substr(0, full.size() - 5) + L".jpg";
            r = HttpSend(g_api, q.c_str(), ReadAll(jpg), L"image/jpeg", token, extra);
        }
        // 401 y 403: el token venció y el latido lo renueva. No se pierde lo pendiente.
        if (r.status == 0 || r.status == 401 || r.status == 403 || r.status == 429 || r.status >= 500) {
            if (r.status != 401 && r.status != 403) Log(L"cola: la subida respondió " + std::to_wstring(r.status));
            return;  // Se reintenta más tarde
        }
        if (r.status >= 300) Log(L"cola: el servidor rechazó un envío, " + std::to_wstring(r.status));
        else if (proc) sentProc++;
        else Log(L"captura subida");
        DeleteFileW(full.c_str());
        DeleteFileW((base + L".hdr").c_str());
        if (!jpg.empty()) DeleteFileW(jpg.c_str());
    }
    if (sentProc) Log(L"procesos enviados");
}

void Loop() {
    CoInitializeEx(nullptr, COINIT_MULTITHREADED);
    SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_BELOW_NORMAL);
    std::wstring current;
    std::map<std::wstring, Proc> known;
    std::map<std::wstring, Proc> mods;  // Módulos ya enviados del juego actual
    DWORD gamePid = 0, filesPid = 0;
    bool modsDenied = false;
    std::set<std::wstring> seen;  // Handles, overlays, drivers y archivos ya enviados en esta sesión
    ULONGLONG nextScan = 0, nextShot = 0, nextFlush = 0, nextMods = 0, nextHandles = 0, nextOverlays = 0, nextRequestTry = 0;
    std::map<std::wstring, ULONGLONG> pending;  // Capturas pedidas por el staff que todavía no se pudieron tomar, con cuándo llegaron
    std::set<std::wstring> handled;             // Las ya resueltas en esta sesión, para no repetirlas si el latido las vuelve a traer
    std::wstring lastWhy;
    // Manda los módulos nuevos del juego. Si cambió el proceso (se reabrió el juego), empieza de cero.
    auto scanModules = [&](const std::wstring& session) {
        GameState gs = GameScan();
        DWORD pid = gs.pid;
        if (pid != gamePid) { gamePid = pid; mods.clear(); modsDenied = false; g_denPid = pid; g_denCount = 0; }
        if (!pid || gs.eac) return;  // Con el EAC prendido no se le pide nada al juego: el EAC lo puede tomar como un cheat
        bool denied = false;
        auto cur = Modules(pid, denied);
        if (denied) g_denCount++;
        else g_denCount = 0;
        std::vector<std::pair<const wchar_t*, Proc>> evs;
        if (denied) {
            if (!modsDenied) {
                Proc p;
                p.pid = pid;
                p.name = gs.exe.empty() ? OBF(L"CMLauncher.exe") : gs.exe;
                p.note = L"access_denied";  // Windows no deja listar los módulos: no es indicio de nada
                evs.push_back({L"module", p});
                Log(L"módulos del juego: acceso denegado");
            }
            modsDenied = true;
        }
        for (auto& [k, p] : cur) {
            if (mods.count(k)) continue;
            Enrich(p);
            evs.push_back({L"module", p});
            mods.emplace(k, p);
        }
        if (!evs.empty()) {
            QueueProcesses(session, evs);
            Log(L"módulos del juego: " + std::to_wstring(evs.size()) + L" nuevos");
        }
    };
    auto schedule = [&](int mn, int mx) { return GetTickCount64() + std::uniform_int_distribution<int>(mn, std::max(mn, mx))(g_rng) * 1000ULL; };

    while (WaitForSingleObject(g_quit, 500) != WAIT_OBJECT_0) {
        std::wstring session;
        std::vector<std::wstring> requests;
        int mn, mx;
        {
            std::lock_guard<std::mutex> l(g_mu);
            session = g_session;
            requests.swap(g_requests);
            mn = g_min;
            mx = g_max;
        }
        if (session != current) {
            current = session;
            known.clear();
            mods.clear();
            seen.clear();
            gamePid = filesPid = 0;
            nextMods = nextHandles = nextOverlays = nextRequestTry = 0;
            pending.clear();
            handled.clear();
            lastWhy.clear();
            g_files.clear();
            if (!session.empty()) {
                // Inventario inicial
                known = Snapshot();
                std::vector<std::pair<const wchar_t*, Proc>> evs;
                for (auto& [k, p] : known) { Enrich(p); evs.push_back({L"inventory", p}); }
                QueueProcesses(session, evs);
                Log(L"inventario inicial: " + std::to_wstring(evs.size()) + L" procesos");
                if (Config().drivers) QueueFindings(session, L"driver", DetectDrivers(), &seen);
                nextScan = GetTickCount64() + 1000;
                nextShot = schedule(mn, mx);
            } else {
                Log(L"monitoreo detenido");
            }
        }
        ULONGLONG now = GetTickCount64();
        if (!session.empty()) {
            // Reconciliación: al comparar el estado completo no se pierden eventos.
            if (now >= nextScan) {
                nextScan = now + 1000;
                auto cur = Snapshot();
                std::vector<std::pair<const wchar_t*, Proc>> evs;
                for (auto& [k, p] : cur) {
                    auto it = known.find(k);
                    if (it == known.end()) { Enrich(p); evs.push_back({L"start", p}); }
                    else p = it->second;
                }
                for (auto& [k, p] : known) if (!cur.count(k)) evs.push_back({L"end", p});
                known = std::move(cur);
                if (!evs.empty()) QueueProcesses(session, evs);
            }
            AgentConfig cfg = Config();
            if (now >= nextMods) {
                nextMods = now + std::max(2, cfg.modulesEvery) * 1000ULL;
                scanModules(session);
                // Los archivos del juego, una vez por cada vez que se abre el juego.
                if (cfg.gameFiles && gamePid && gamePid != filesPid) {
                    filesPid = gamePid;
                    QueueFindings(session, L"game_file", DetectGameFiles(gamePid, cfg.files), nullptr);
                }
            }
            if (cfg.handles && now >= nextHandles) {
                nextHandles = now + std::max(3, cfg.handlesEvery) * 1000ULL;
                GameState gs = GameScan();
                if (!gs.eac) QueueFindings(session, L"handle", DetectHandles(gs.pid), &seen);
            }
            if (cfg.overlays && now >= nextOverlays) {
                nextOverlays = now + std::max(2, cfg.overlaysEvery) * 1000ULL;
                QueueFindings(session, L"overlay", DetectOverlays(GameScan().pid), &seen);
            }
            // Sin aviso al jugador (Kyan, 2026-11-27): si se entera, cierra la trampa antes de la captura.
            // El latido la repite mientras siga pendiente: se toma una vez. Con el juego minimizado o sin ventana espera hasta 4 minutos
            // (la base la vence a los 5) y se reintenta cada 2 s, así sale apenas vuelve al juego.
            for (const auto& req : requests)
                if (!handled.count(req) && !pending.count(req)) pending.emplace(req, now);
            if (!pending.empty() && now >= nextRequestTry) {
                Shot s;
                std::wstring why;
                CapResult r = Capture(s, why);
                for (auto it = pending.begin(); it != pending.end();) {
                    if (r == CapResult::Ok) {
                        QueueShot(session, it->first, s);
                        Log(L"captura solicitada: tomada");
                    } else if (now - it->second >= 240000) {
                        Log(L"captura solicitada: no se pudo (" + why + L")");
                        HttpSend(g_api, (L"/api/v1/anticheat/requests/" + it->first + L"/result").c_str(), std::string("{\"result\":\"") + (r == CapResult::Failed ? "failed" : "not_foreground") + "\"}", L"application/json", Widen(LoadSecret(L"access")));
                    } else {
                        ++it;
                        continue;
                    }
                    handled.insert(it->first);
                    it = pending.erase(it);
                }
                nextRequestTry = now + 2000;
            }
            if (now >= nextShot) {
                Shot s;
                std::wstring why;
                CapResult r = Capture(s, why);
                if (r == CapResult::Ok) { QueueShot(session, L"", s); nextShot = g_opt.everySeconds ? now + g_opt.everySeconds * 1000ULL : schedule(mn, mx); }
                else {
                    // Minimizado se reintenta seguido: la captura sale apenas vuelve al juego. El log no se repite mientras no cambie el motivo.
                    if (why != lastWhy) Log(L"captura omitida: " + why);
                    lastWhy = why;
                    nextShot = now + (g_opt.everySeconds ? g_opt.everySeconds * 1000ULL : r == CapResult::Minimized ? 5000 : 30000);
                }
                if (r == CapResult::Ok) lastWhy.clear();
            }
        }
        if (now >= nextFlush) {
            nextFlush = now + 3000;
            Flush();
        }
    }
    CoUninitialize();
}
}  // namespace

static std::thread* g_thread = nullptr;

bool EacServiceRunning() {
    bool on = false;
    if (SC_HANDLE scm = OpenSCManagerW(nullptr, nullptr, SC_MANAGER_CONNECT)) {
        if (SC_HANDLE s = OpenServiceW(scm, OBF(L"EasyAntiCheat_EOS").c_str(), SERVICE_QUERY_STATUS)) {
            SERVICE_STATUS st{};
            if (QueryServiceStatus(s, &st)) on = st.dwCurrentState == SERVICE_RUNNING || st.dwCurrentState == SERVICE_START_PENDING;
            CloseServiceHandle(s);
        }
        CloseServiceHandle(scm);
    }
    return on;
}

// El juego y el EAC, sin tocar el proceso del juego: la lista de procesos, la ruta (con el permiso mínimo, el del Administrador
// de tareas), el clientmod.ini y el estado del servicio de EAC.
GameState GameScan() {
    GameState g;
    HANDLE snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snap == INVALID_HANDLE_VALUE) return g;
    PROCESSENTRY32W e{};
    e.dwSize = sizeof(e);
    static const std::wstring game = OBF(L"CMLauncher.exe"), hl2 = OBF(L"hl2.exe"), boot = OBF(L"ClientModEAC.exe");
    struct P { DWORD pid, parent; std::wstring name; };
    std::vector<P> all;
    for (BOOL ok = Process32FirstW(snap, &e); ok; ok = Process32NextW(snap, &e)) {
        all.push_back({e.th32ProcessID, e.th32ParentProcessID, e.szExeFile});
        if (_wcsicmp(e.szExeFile, hl2.c_str()) == 0) g.hl2 = true;
    }
    CloseHandle(snap);

    // El juego es un CMLauncher.exe con clientmod.ini al lado: un programa cualquiera renombrado no cuenta.
    // Si Windows no deja leer la ruta, se acepta sin poder comprobarlo.
    // CM Launcher y el juego pueden ser dos CMLauncher.exe: el juego es el de la ventana más grande (o minimizada), no el primero
    // de la lista (docs/bitacora/2026-11-28-anticheat-administrador-y-capturas).
    DWORD parent = 0;
    bool pathUnknown = false;
    LONG bestArea = -1;
    for (const auto& p : all) {
        if (_wcsicmp(p.name.c_str(), game.c_str()) != 0) continue;
        std::wstring path = ProcessPath(p.pid), dir;
        bool unknown = path.empty();
        if (!unknown) {
            dir = path.substr(0, path.find_last_of(L'\\'));
            if (GetFileAttributesW((dir + OBF(L"\\clientmod.ini")).c_str()) == INVALID_FILE_ATTRIBUTES) continue;
        }
        if (unknown && g.pid && !pathUnknown) continue;  // Uno comprobado gana a uno sin ruta
        LONG area = GameWindowOf(p.pid).area;
        if (g.pid && (unknown == pathUnknown) && area <= bestArea) continue;
        g.pid = p.pid;
        g.dir = dir;
        parent = p.parent;
        pathUnknown = unknown;
        bestArea = area;
    }
    g.clientmod = g.pid != 0;
    if (g.clientmod) g.exe = game;
    {
        // 0.7.3 (csgo_port): CS:GO y CSSO. El ejecutable tiene que estar junto a la carpeta de su juego (csgo\ o csso\), como en una
        // instalación de Steam: un programa cualquiera renombrado no cuenta. Si Windows no deja leer la ruta, se acepta sin comprobarlo.
        static const std::wstring csgo = OBF(L"csgo.exe"), csso64 = OBF(L"csso_win64.exe"), csso32 = OBF(L"csso_win32.exe");
        for (const auto& p : all) {
            bool isGo = _wcsicmp(p.name.c_str(), csgo.c_str()) == 0;
            bool isSo = _wcsicmp(p.name.c_str(), csso64.c_str()) == 0 || _wcsicmp(p.name.c_str(), csso32.c_str()) == 0;
            if (!isGo && !isSo) continue;
            std::wstring path = ProcessPath(p.pid), dir;
            if (!path.empty()) {
                dir = path.substr(0, path.find_last_of(L'\\'));
                DWORD a = GetFileAttributesW((dir + (isGo ? OBF(L"\\csgo") : OBF(L"\\csso"))).c_str());
                if (a == INVALID_FILE_ATTRIBUTES || !(a & FILE_ATTRIBUTE_DIRECTORY)) continue;
            }
            if (g.clientmod) { g.both = true; break; }  // Gana ClientMod; el jugador recibe el aviso
            g.pid = p.pid;
            g.dir = dir;
            g.exe = p.name;
            g.csgo = isGo;
            g.csso = isSo;
            break;
        }
        if (!g.clientmod) return g;
    }

    // 1. Lo lanzó el arranque del EAC.
    for (const auto& p : all)
        if (p.pid == parent && _wcsicmp(p.name.c_str(), boot.c_str()) == 0) { g.eac = true; g.eacWhy = "parent"; }
    // 2. CM Launcher guarda la opción en clientmod.ini ([Launcher] Anticheat=true o false).
    bool iniKnown = false;
    if (!g.eac && !g.dir.empty()) {
        wchar_t v[16] = {};
        GetPrivateProfileStringW(L"Launcher", OBF(L"Anticheat").c_str(), L"", v, 16, (g.dir + OBF(L"\\clientmod.ini")).c_str());
        if (_wcsicmp(v, L"true") == 0 || wcscmp(v, L"1") == 0) { g.eac = true; g.eacWhy = "ini"; }
        iniKnown = v[0] != 0;
    }
    // 3. El servicio de EAC solo cuenta si no se pudo leer la opción: otro juego con EAC también lo prende.
    g.eacService = EacServiceRunning();
    if (!g.eac && g.eacService && (!iniKnown || pathUnknown)) { g.eac = true; g.eacWhy = "service"; }
    // 4. Windows niega dos veces seguidas la lista de módulos y el servicio de EAC está corriendo. Sin el servicio, la causa
    //    es otra (el juego abierto como administrador) y no es indicio de nada.
    if (!g.eac && g.eacService && g_denPid == g.pid && g_denCount >= 2) { g.eac = true; g.eacWhy = "denied"; }
    return g;
}

std::wstring FileSha256(const std::wstring& path) {
    HANDLE f = CreateFileW(path.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING, FILE_FLAG_SEQUENTIAL_SCAN, nullptr);
    if (f == INVALID_HANDLE_VALUE) return {};
    std::wstring h = Sha256([&](BYTE* b, DWORD n) { DWORD r = 0; return ReadFile(f, b, n, &r, nullptr) ? r : 0; });
    CloseHandle(f);
    return h;
}

std::string SignText(const std::string& text) { return Sign(text); }

std::wstring TextSha256(const std::string& data) { return ShaOf(data.data(), data.size()); }

AgentConfig EvidenceCurrentConfig() { return Config(); }

bool EvidenceEnsureKey(const std::wstring& token) { return EnsureKey(token); }

void EvidenceConfigure(const AgentConfig& c) {
    std::lock_guard<std::mutex> l(g_cfgMu);
    g_cfg = c;
}

void EvidenceStart(const std::wstring& api, const EvidenceOptions& opt) {
    g_api = api;
    g_opt = opt;
    g_quit = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    g_thread = new std::thread(Loop);
}

#ifdef AC_TEST
// Solo pruebas: una captura como la tomaría la sesión. Devuelve "método" o "motivo" y guarda el .jpg. Con título, de esa ventana;
// con "-", del juego de verdad (CMLauncher.exe), 5 s después, para dar tiempo a volver al juego o a hacer Alt+Tab.
std::wstring EvidenceTestCapture(const std::wstring& title, const std::wstring& jpgPath) {
    if (title == L"-") Sleep(5000);
    else { g_opt.gameTitle = title; g_opt.minWidth = 100; }
    Shot s;
    std::wstring why;
    CapResult r = Capture(s, why);
    if (r != CapResult::Ok) return L"no: " + why;
    WriteFileAll(jpgPath, s.jpeg.data(), s.jpeg.size());
    return std::wstring(s.method) + L" " + std::to_wstring(s.w) + L"x" + std::to_wstring(s.h);
}
#endif

void EvidenceUpdate(const std::wstring& session, int minS, int maxS, const std::vector<std::wstring>& requests) {
    std::lock_guard<std::mutex> l(g_mu);
    g_session = session;
    if (minS > 0) g_min = g_opt.everySeconds ? g_opt.everySeconds : minS;
    if (maxS > 0) g_max = g_opt.everySeconds ? g_opt.everySeconds : maxS;
    g_requests.insert(g_requests.end(), requests.begin(), requests.end());
}

void EvidenceForget() {
    std::wstring dir = DataDir() + L"\\spool";
    WIN32_FIND_DATAW fd;
    HANDLE h = FindFirstFileW((dir + L"\\*").c_str(), &fd);
    if (h != INVALID_HANDLE_VALUE) {
        do { if (!(fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY)) DeleteFileW((dir + L"\\" + fd.cFileName).c_str()); } while (FindNextFileW(h, &fd));
        FindClose(h);
    }
    DeleteSecret(L"devicekey");
    g_keySent = false;
}

void EvidenceStop() {
    if (!g_thread) return;
    SetEvent(g_quit);
    g_thread->join();
    delete g_thread;
    g_thread = nullptr;
}
