# StreamKit voice overlay の実物（2026-11-27 取得）

`main.css` は https://streamkit.discord.com/static/css/main.32bcc709.css の写し。DOM は同サイトの JS（Voice コンポーネント）から読み取った。

```html
<div class="Voice_voiceContainer__adk9M voice_container">
  <ul class="Voice_voiceStates__a121W voice_states">
    <li class="Voice_voiceState__OCoZh [Voice_smallAvatar__tPOas] [mute deaf self_mute self_deaf wrapper_speaking is_widget_owner] voice_state" data-userid="ID">
      <img class="Voice_avatar__htiqH [Voice_avatarSpeaking__lE+4m] [Voice_smallAvatarAvatar__gX9I5] voice_avatar" src="..." alt="">
      <div class="Voice_user__8fGwX [Voice_smallAvatarUser__pIEbt] voice_username">   <!-- hide_names=true だと出ない -->
        <span class="Voice_name__TALd9" style="color; font-size; -webkit-text-stroke; text-shadow; box-shadow; background-color: rgba(...)">名前</span>
      </div>
    </li>
  </ul>
</div>
```

- 固定クラス（ハッシュなし）: `voice_container` `voice_states` `voice_state` `voice_avatar` `voice_username` と状態クラス `wrapper_speaking` `mute` `deaf` `self_mute` `self_deaf` `is_widget_owner`。ハッシュ付きより安定するので生成 CSS はこちらを優先できる。
- 名前の span は inline style を持つ（URL パラメーターが元）。上書きには `!important` が要る。
- 並び順: 名前の `localeCompare`（`streamer_avatar_first` で自分が先頭）。
- URL パラメーター既定値: text_color #ffffff / text_size 14 / text_outline_color #000000 / text_outline_size 0 / text_shadow_color #000000 / text_shadow_size 0 / bg_color #1e2124 / bg_opacity 0.95 / bg_shadow_color #000000 / bg_shadow_size 0 / limit_speaking / small_avatars / hide_names / streamer_avatar_first。
- 話者の枠は `border-color: var(--status-green)`。アバター 50px、`small_avatars` で 40px。
- headless ブラウザでは Discord アプリの RPC（127.0.0.1:6463–6472）に繋がらず、一覧は空になる。
