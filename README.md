# もじランド（ドーナツくんと ひらがな・かず あそび）

3歳向けの Android タブレット用アプリ。ドーナツくんが声で案内します。

## タブレットに入れる
1. タブレットのブラウザでこのリポジトリの **Releases**（右側）を開く
2. いちばん上の `mojiland.apk` をタップしてダウンロード → 開いてインストール
3. 2回目以降も同じ手順で上書きインストール（記録は消えません）

## あそび
えずかん / もじさがし / かずあそび / なまえ / しかけ（ごほうび） / おきがえ。決めた時間（初期10分）でおやすみして終わります。
画面右上の「おとな」を1.5秒長押しすると、時間・BGM・声の設定。

## 作り方
main に push すると GitHub Actions が
1. VOICEVOX エンジンで全セリフを音声ファイルにし（`tools/gen_voice.py`）
2. 丸文字フォントを使う文字だけに切り出し
3. `www/` を WebView アプリに入れて APK を作り、Releases に置きます（`.github/workflows/build-apk.yml`）

### 設定（Settings → Secrets and variables → Actions）
- Secret `CHILD_NAME`：子どもの名前（ひらがな）。リポジトリには書かれません。
- Secret `KEYSTORE_PASS`：署名鍵の合言葉（8文字以上・自分で決める）。最初のビルドで鍵を作り、この合言葉で暗号化して `android/app/family.keystore.enc` に保存します。以後は毎回同じ鍵で署名するので上書きインストールでき、記録が消えません。
- Variable `VOICE_ID`（任意）：VOICEVOX の話者スタイルID。未設定なら 3（ずんだもん ノーマル）。
- Variable `VOICE_SPEED` / `VOICE_PITCH`（任意）：初期 0.95 / 0.0。

## クレジット
- 音声：VOICEVOX（話者名はアプリの「おとな」設定に表示）
- フォント：M PLUS Rounded 1c（SIL Open Font License）
- 3D：three.js（MIT）
