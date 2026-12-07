var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/Game.ts
import * as THREE3 from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// src/audio/SoundManager.ts
var import_howler = __toESM(require_howler());
var SoundManager = class {
  bgm = null;
  sfx = {};
  currentZone = "sunny";
  started = false;
  muted = false;
  unlockAndStart() {
    if (this.started) return;
    this.started = true;
    try {
      this.bgm = {
        sunny: new import_howler.Howl({ src: ["assets/audio/bgm_sunny.mp3"], loop: true, volume: 0.34 }),
        rain: new import_howler.Howl({ src: ["assets/audio/bgm_rain.mp3"], loop: true, volume: 0 }),
        underwater: new import_howler.Howl({ src: ["assets/audio/bgm_underwater.mp3"], loop: true, volume: 0 })
      };
      const sfxNames = ["chime", "crab", "splash", "lens", "sticker", "balloon"];
      for (const name of sfxNames) {
        this.sfx[name] = new import_howler.Howl({
          src: [`assets/audio/sfx_${name}.wav`],
          volume: name === "balloon" ? 0.65 : 0.55
        });
      }
      this.bgm.sunny.play();
      this.bgm.rain.play();
      this.bgm.underwater.play();
      this.applyZoneVolumes(true);
    } catch {
    }
  }
  setZone(zone) {
    if (this.currentZone === zone) return;
    this.currentZone = zone;
    this.applyZoneVolumes(false);
  }
  applyZoneVolumes(immediate) {
    if (!this.bgm) return;
    const target = {
      sunny: this.currentZone === "sunny" ? 0.34 : 0,
      rain: this.currentZone === "rain" ? 0.36 : 0,
      underwater: this.currentZone === "underwater" ? 0.38 : 0
    };
    const ms = immediate ? 50 : 750;
    Object.keys(this.bgm).forEach((z) => {
      const track = this.bgm[z];
      track.fade(track.volume(), target[z], ms);
    });
  }
  playSfx(name) {
    if (!this.started || this.muted) return;
    try {
      this.sfx[name]?.play();
    } catch {
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    try {
      import_howler.Howler.mute(this.muted);
    } catch {
    }
    return this.muted;
  }
  isMuted() {
    return this.muted;
  }
};

// src/platform.ts
var memFallback = /* @__PURE__ */ new Map();
var DEFAULT_PROFILE = {
  bestTimeSeconds: null,
  bestScore: 0,
  unlockedStickers: []
};
async function loadProfile() {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      const raw = await Promise.race([
        storage.get("mycoral_profile", null),
        new Promise((resolve) => setTimeout(() => resolve(null), 600))
      ]);
      if (raw && typeof raw === "object") {
        return {
          bestTimeSeconds: typeof raw.bestTimeSeconds === "number" && Number.isFinite(raw.bestTimeSeconds) ? raw.bestTimeSeconds : null,
          bestScore: typeof raw.bestScore === "number" && Number.isFinite(raw.bestScore) ? raw.bestScore : 0,
          unlockedStickers: Array.isArray(raw.unlockedStickers) ? raw.unlockedStickers.filter((x) => typeof x === "string") : []
        };
      }
    } catch {
    }
  }
  const mem = memFallback.get("mycoral_profile");
  return mem ? { ...DEFAULT_PROFILE, ...mem } : { ...DEFAULT_PROFILE };
}
async function saveProfile(profile) {
  memFallback.set("mycoral_profile", profile);
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      await storage.set("mycoral_profile", profile);
    } catch {
    }
  }
}
function setTouchControls(controls) {
  try {
    window.pillowfort?.gamepad?.setControls(controls);
  } catch {
  }
}

// src/data/mycology.ts
var MYCORAL_ANSWERS = [
  "True Hyphae",
  "Pseudohyphae",
  "Septated Hyphae",
  "Aseptate Hyphae"
];
var SPORE_ANSWERS = [
  "Arthroconidia",
  "Phialoconidia",
  "Ascospores",
  "Basidiospores",
  "Sporangiospores",
  "Blastoconidia",
  "Chlamydoconidia",
  "Zygospore",
  "Tuberculate macroconidia",
  "Spherule"
];
var SPECIMEN_DEFS = [
  // Phase 1: Underwater Mycoral (4 morphologies)
  {
    id: "true_hyphae",
    name: "True Hyphae",
    kind: "mycoral",
    habitat: "reef",
    modelFile: "assets/models/mycoral_true.glb",
    tintHex: "#f06e92",
    summary: "Uniform, parallel-walled cylindrical filaments emerging straight without pinch points.",
    microHint: "Look for smooth, parallel cell walls with no constrictions at junctions.",
    questions: [
      {
        prompt: "Uniform, parallel-walled fungal filaments emerging from a germ tube without constrictions",
        answer: "True Hyphae"
      }
    ]
  },
  {
    id: "pseudohyphae",
    name: "Pseudohyphae",
    kind: "mycoral",
    habitat: "reef",
    modelFile: "assets/models/mycoral_pseudo.glb",
    tintHex: "#f59254",
    summary: "Chains of elongated budding yeast cells pinched tightly at every junction like linked sausages.",
    microHint: "Notice the pinched, sausage-link constrictions separating each elongated bud.",
    questions: [
      {
        prompt: "Sausage-like chains of elongated budding cells pinched at junctions (seen in Candida)",
        answer: "Pseudohyphae"
      }
    ]
  },
  {
    id: "septated_hyphae",
    name: "Septated Hyphae",
    kind: "mycoral",
    habitat: "reef",
    modelFile: "assets/models/mycoral_septate.glb",
    tintHex: "#35d6c8",
    summary: "Branching hyphae partitioned into cellular compartments by crisp cross-walls (septa) at ~45\xB0 angles.",
    microHint: "Distinct glowing cross-walls (septa) segment each filament with acute 45\xB0 forks.",
    questions: [
      {
        prompt: "Fungal filaments divided into neat compartments by cross-walls with 45\xB0 branching",
        answer: "Septated Hyphae"
      }
    ]
  },
  {
    id: "aseptate_hyphae",
    name: "Aseptate Hyphae",
    kind: "mycoral",
    habitat: "reef",
    modelFile: "assets/models/mycoral_aseptate.glb",
    tintHex: "#a76ef5",
    summary: "Broad, ribbon-like coenocytic tubes lacking cross-walls, branching at wide ~90\xB0 angles.",
    microHint: "Broad uninterrupted ribbon tubes with zero septa and wide 90\xB0 branches.",
    questions: [
      {
        prompt: "Wide, ribbon-like continuous coenocytic tubes lacking cross-walls with 90\xB0 branches",
        answer: "Aseptate Hyphae"
      }
    ]
  },
  // Phase 2: Land & Jungle Fungal Spores (10 unique spore types, all 30 user prompts)
  {
    id: "arthroconidia",
    name: "Arthroconidia",
    kind: "spore",
    habitat: "jungle",
    tintHex: "#f5b841",
    summary: "Barrel-shaped asexual spores formed when existing hyphal segments fragment apart.",
    microHint: "Alternating barrel-shaped cells snapping directly out of a segmented hypha.",
    questions: [
      { prompt: "Spores from hyphal fragmentation", answer: "Arthroconidia" },
      { prompt: "Spores in Coccidioides mold", answer: "Arthroconidia" },
      { prompt: "Spores from broken hyphae", answer: "Arthroconidia" },
      { prompt: "Barrel-shaped spores of Coccidioides", answer: "Arthroconidia" },
      { prompt: "Hyphal segments becoming spores", answer: "Arthroconidia" },
      { prompt: "Conidia formed by fragmentation", answer: "Arthroconidia" }
    ]
  },
  {
    id: "phialoconidia",
    name: "Phialoconidia",
    kind: "spore",
    habitat: "flower",
    tintHex: "#39d996",
    summary: "Asexual chains of conidia extruded from flask-shaped phialides on Aspergillus or Penicillium brushes.",
    microHint: "Flask-shaped phialide tips extruding beaded spore chains in radiating or brush heads.",
    questions: [
      { prompt: "Spores on an Aspergillus head", answer: "Phialoconidia" },
      { prompt: "Spores on Penicillium brushes", answer: "Phialoconidia" },
      { prompt: "Spores on an Aspergillus conidiophore", answer: "Phialoconidia" },
      { prompt: "Spores on Penicillium conidiophores", answer: "Phialoconidia" }
    ]
  },
  {
    id: "ascospores",
    name: "Ascospores",
    kind: "spore",
    habitat: "jungle",
    requiresRain: true,
    tintHex: "#7ef252",
    summary: "Sexual spores\u2014typically eight\u2014formed inside a protective sac called an ascus.",
    microHint: "Translucent pod-like ascus sac enclosing eight neat golden sexual spores.",
    questions: [
      { prompt: "Sexual spores inside a sac", answer: "Ascospores" },
      { prompt: "Often eight spores per ascus", answer: "Ascospores" },
      { prompt: "Sexual spores of Ascomycota", answer: "Ascospores" },
      { prompt: "Spores inside Saccharomyces asci", answer: "Ascospores" },
      { prompt: "Spores enclosed in asci", answer: "Ascospores" }
    ]
  },
  {
    id: "basidiospores",
    name: "Basidiospores",
    kind: "spore",
    habitat: "mushroom",
    requiresRain: true,
    tintHex: "#b366ff",
    summary: "Sexual spores\u2014often four\u2014borne externally on club-shaped basidia along mushroom gills.",
    microHint: "Club-shaped basidium perched on mushroom gills holding four external spores.",
    questions: [
      { prompt: "Sexual spores on mushroom gills", answer: "Basidiospores" },
      { prompt: "Often four spores per basidium", answer: "Basidiospores" },
      { prompt: "Sexual spores of Basidiomycota", answer: "Basidiospores" },
      { prompt: "Sexual spores of Cryptococcus", answer: "Basidiospores" }
    ]
  },
  {
    id: "sporangiospores",
    name: "Sporangiospores",
    kind: "spore",
    habitat: "bluff",
    tintHex: "#4ecdc4",
    summary: "Asexual spores packed inside a stalked sporangium sac (characteristic of Mucor and Rhizopus).",
    microHint: "Round globe-like sac atop an aerial stalk bursting with dark asexual spores.",
    questions: [
      { prompt: "Asexual spores of Rhizopus", answer: "Sporangiospores" },
      { prompt: "Asexual spores of Mucor", answer: "Sporangiospores" },
      { prompt: "Asexual spores in a stalked sac", answer: "Sporangiospores" }
    ]
  },
  {
    id: "blastoconidia",
    name: "Blastoconidia",
    kind: "spore",
    habitat: "flower",
    tintHex: "#ff7096",
    summary: "Asexual budding daughter cells pinching off mother yeasts like Candida or Rhodotorula.",
    microHint: "Oval mother yeast cells pinching out smaller daughter buds.",
    questions: [
      { prompt: "Budding yeast cells", answer: "Blastoconidia" },
      { prompt: "Budding cells of Candida", answer: "Blastoconidia" },
      { prompt: "Budding cells of Rhodotorula", answer: "Blastoconidia" }
    ]
  },
  {
    id: "chlamydoconidia",
    name: "Chlamydoconidia",
    kind: "spore",
    habitat: "jungle",
    tintHex: "#ffd166",
    summary: "Large, thick-walled resting asexual spores formed at the tips of Candida pseudohyphae.",
    microHint: "Enlarged, double-walled spherical resting cell sitting at a hyphal tip.",
    questions: [
      { prompt: "Thick-walled cells found in Candida", answer: "Chlamydoconidia" }
    ]
  },
  {
    id: "zygospore",
    name: "Zygospore",
    kind: "spore",
    habitat: "mushroom",
    requiresRain: true,
    tintHex: "#ff8c42",
    summary: "Thick-walled dark sexual resting spore formed when two compatible Mucorales hyphae fuse.",
    microHint: "Warty, thick-walled dark sphere suspended between two fusing hyphal bridges.",
    questions: [
      { prompt: "Sexual resting spore of Rhizopus", answer: "Zygospore" }
    ]
  },
  {
    id: "tuberculate_macroconidia",
    name: "Tuberculate macroconidia",
    kind: "spore",
    habitat: "bluff",
    tintHex: "#94f27f",
    summary: "Large, gear-like spiked macroconidia diagnostic of the Histoplasma mold phase.",
    microHint: "Distinctive cogwheel-like sphere studded with finger-like tubercles.",
    questions: [
      { prompt: "Macroconidia of Histoplasma mold", answer: "Tuberculate macroconidia" }
    ]
  },
  {
    id: "spherule",
    name: "Spherule",
    kind: "spore",
    habitat: "bluff",
    tintHex: "#5eead4",
    summary: "Large thick-walled tissue form of Coccidioides packed tightly with hundreds of endospores.",
    microHint: "Giant round tissue capsule brimming with tiny internal endospores.",
    questions: [
      { prompt: "Tissue form of Coccidioides", answer: "Spherule" },
      { prompt: "Round tissue structure filled with endospores", answer: "Spherule" }
    ]
  }
];
function getChoicesForSpecimen(def, seed) {
  if (def.kind === "mycoral") {
    return [...MYCORAL_ANSWERS];
  }
  const pool = SPORE_ANSWERS.filter((a) => a !== def.name);
  const copy = [...pool];
  let s = seed + def.name.length * 17;
  for (let i = copy.length - 1; i > 0; i--) {
    s = s * 1664525 + 1013904223 >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const choices = [def.name, copy[0], copy[1], copy[2]];
  for (let i = choices.length - 1; i > 0; i--) {
    s = s * 1664525 + 1013904223 >>> 0;
    const j = s % (i + 1);
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

// src/ui/MicroscopeCanvas.ts
function drawMorphologyFrame(ctx, id, w, h, t) {
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createRadialGradient(w * 0.45, h * 0.42, w * 0.05, w * 0.5, h * 0.5, w * 0.55);
  grad.addColorStop(0, "#0d3d4a");
  grad.addColorStop(0.75, "#07222b");
  grad.addColorStop(1, "#031218");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(94, 234, 212, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h / 2);
  ctx.lineTo(w * 0.88, h / 2);
  ctx.moveTo(w / 2, h * 0.12);
  ctx.lineTo(w / 2, h * 0.88);
  ctx.stroke();
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const scale = Math.min(w, h) / 210;
  ctx.scale(scale, scale);
  const pulse = Math.sin(t * 3) * 0.5 + 0.5;
  switch (id) {
    case "true_hyphae": {
      ctx.strokeStyle = "#ff7da0";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-60, 42);
      ctx.quadraticCurveTo(-10, 6, 62, -48);
      ctx.stroke();
      ctx.strokeStyle = "#ffd1dc";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = "#ff7da0";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.quadraticCurveTo(18, -14, 50, -6);
      ctx.stroke();
      ctx.strokeStyle = "#ffd1dc";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "#ff6b78";
      ctx.beginPath();
      ctx.ellipse(-62, 44, 15, 12, -0.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "pseudohyphae": {
      const pts = [
        [-62, 46, -0.6, 17, 10],
        [-34, 24, -0.6, 17, 10],
        [-6, 2, -0.6, 17, 10],
        [22, -20, -0.6, 16, 9],
        [48, -42, -0.6, 15, 9],
        [-4, 24, 0.5, 14, 8],
        [20, 40, 0.5, 13, 8]
      ];
      for (let i = 0; i < pts.length; i++) {
        const [x, y, ang, rx, ry] = pts[i];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = i % 2 === 0 ? "#ffa154" : "#ffbe76";
        ctx.strokeStyle = "#fff0d6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + Math.sin(t * 4 + i) * 0.6, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "septated_hyphae": {
      ctx.lineCap = "round";
      const drawTube = (x1, y1, x2, y2, lw) => {
        ctx.strokeStyle = "#24c4b8";
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = "#a7fff7";
        ctx.lineWidth = lw * 0.55;
        ctx.stroke();
      };
      drawTube(-64, 52, 54, -46, 15);
      drawTube(-8, 5, 42, 44, 13);
      drawTube(8, -8, -28, -56, 12);
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 3.2;
      const septa = [
        [-42, 34, -0.7],
        [-22, 17, -0.7],
        [14, -13, -0.7],
        [34, -30, -0.7],
        [16, 24, 0.7],
        [-10, -32, -0.9]
      ];
      for (const [sx, sy, a] of septa) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(7, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "aseptate_hyphae": {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#9b6bff";
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(-66, 38);
      ctx.lineTo(62, 16);
      ctx.moveTo(-10, 28);
      ctx.lineTo(-18, -58);
      ctx.moveTo(26, 22);
      ctx.lineTo(36, -42);
      ctx.stroke();
      ctx.strokeStyle = "#d9c4ff";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.fillStyle = "#58ffcf";
      for (let i = 0; i < 9; i++) {
        const nx = -52 + (i * 15 + t * 18) % 108;
        const ny = 35 - (nx + 52) * 0.16;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "arthroconidia": {
      for (let i = -3; i <= 3; i++) {
        const bx = i * 21;
        const by = -i * 10 + Math.sin(t * 2 + i) * 1.5;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.42);
        if (Math.abs(i) % 2 === 0) {
          ctx.fillStyle = "#ffbe3b";
          ctx.strokeStyle = "#fff5cc";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-8, -8, 16, 16, 4);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(255, 220, 150, 0.45)";
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(-7, -7, 14, 14);
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
      break;
    }
    case "phialoconidia": {
      ctx.strokeStyle = "#73e2a7";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 74);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.fillStyle = "#48c78e";
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      for (let a = 0; a < 9; a++) {
        const ang = -Math.PI + 0.35 + a / 8 * (Math.PI - 0.7);
        const dx = Math.cos(ang);
        const dy = Math.sin(ang);
        ctx.fillStyle = "#a3f7bf";
        ctx.beginPath();
        ctx.arc(dx * 25, dy * 25, 4.5, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 1; k <= 4; k++) {
          const dist = 32 + k * 9 + Math.sin(t * 3 + k + a) * 1.2;
          ctx.fillStyle = k % 2 === 0 ? "#50fa7b" : "#b8ff9e";
          ctx.beginPath();
          ctx.arc(dx * dist, dy * dist, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "ascospores": {
      ctx.fillStyle = "rgba(130, 255, 175, 0.18)";
      ctx.strokeStyle = "#7ef252";
      ctx.lineWidth = 3.5;
      ctx.save();
      ctx.rotate(-0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 72, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const sx = -49 + i * 14;
        const sy = Math.sin(t * 2.5 + i) * 3;
        ctx.fillStyle = "#ffd166";
        ctx.strokeStyle = "#fff9db";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 6, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "basidiospores": {
      ctx.fillStyle = "#4a1d78";
      ctx.fillRect(-75, 34, 150, 20);
      ctx.fillStyle = "#9d6bff";
      ctx.beginPath();
      ctx.moveTo(-12, 34);
      ctx.quadraticCurveTo(-20, -14, 0, -22);
      ctx.quadraticCurveTo(20, -14, 12, 34);
      ctx.closePath();
      ctx.fill();
      const tips = [-24, -8, 8, 24];
      ctx.strokeStyle = "#e5ccff";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const tx = tips[i];
        const ty = -42 - (i === 1 || i === 2 ? 6 : 0) + Math.sin(t * 3 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(tx * 0.45, -18);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = "#8cff2e";
        ctx.beginPath();
        ctx.ellipse(tx, ty - 7, 7, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "sporangiospores": {
      ctx.strokeStyle = "#7de8e0";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, 74);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.fillStyle = "rgba(78, 205, 196, 0.24)";
      ctx.strokeStyle = "#4ecdc4";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -16, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2fa8a0";
      ctx.beginPath();
      ctx.arc(0, 6, 16, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#ffbe3b";
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996;
        const r = 10 + i / 16 * 24;
        const sx = Math.cos(a + t * 0.4) * r;
        const sy = -16 + Math.sin(a + t * 0.4) * r;
        if (sy < 12) {
          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "blastoconidia": {
      const drawBud = (x, y, r, ang) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = "#ff7096";
        ctx.strokeStyle = "#ffe5ec";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const budScale = 0.48 + pulse * 0.08;
        ctx.fillStyle = "#ffb3c6";
        ctx.beginPath();
        ctx.ellipse(r * 0.72, -r * 0.95, r * budScale, r * budScale * 1.2, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawBud(-24, 12, 22, -0.3);
      drawBud(28, -14, 18, 0.4);
      break;
    }
    case "chlamydoconidia": {
      ctx.strokeStyle = "#f5b041";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-66, 48);
      ctx.lineTo(4, -6);
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "#fff5d6";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(20, -18, 30 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#c47910";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(20, -18, 22, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "zygospore": {
      ctx.strokeStyle = "#e08e45";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(-74, 6);
      ctx.lineTo(-26, 0);
      ctx.moveTo(74, -6);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.fillStyle = "#7a3319";
      ctx.strokeStyle = "#ff9f45";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffbe3b";
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + t * 0.25;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 31, Math.sin(a) * 31, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "tuberculate_macroconidia": {
      ctx.fillStyle = "#94f27f";
      ctx.strokeStyle = "#e2ffdb";
      ctx.lineWidth = 3;
      const spikes = 14;
      for (let i = 0; i < spikes; i++) {
        const a = i / spikes * Math.PI * 2 + t * 0.3;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.roundRect(24, -4.5, 18, 9, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case "spherule": {
      ctx.fillStyle = "rgba(94, 234, 212, 0.2)";
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 48 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffbe3b";
      for (let i = 0; i < 22; i++) {
        const a = i * 2.39996;
        const r = Math.sqrt((i + 0.5) / 22) * 37;
        ctx.beginPath();
        ctx.arc(Math.cos(a + t * 0.3) * r, Math.sin(a + t * 0.3) * r, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

// src/ui/OverlayUI.ts
var OverlayUI = class {
  root;
  cb;
  journalTab = "mycoral";
  activeScopeCanvas = null;
  activeScopeMorph = null;
  stickerCanvases = [];
  toastMsg = "";
  toastType = "info";
  toastTimer = 0;
  lastScreen = "";
  lastModalKey = "";
  newlyUnlockedId = null;
  // Dynamic HUD element refs so we don't thrash DOM every frame
  hudPhaseEl = null;
  hudMycoralEl = null;
  hudSporeEl = null;
  hudObjectiveEl = null;
  hudWeatherEl = null;
  hudLensBtn = null;
  hudPromptEl = null;
  hudCompassEl = null;
  hudCrosshairEl = null;
  hudToastEl = null;
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
  }
  showToast(msg, type = "info", duration = 3.6) {
    this.toastMsg = msg;
    this.toastType = type;
    this.toastTimer = duration;
  }
  markNewSticker(id) {
    this.newlyUnlockedId = id;
  }
  sync(state, unlockedIds, inspectingSpec, promptInfo, compassText, isMuted, dt, animTime) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }
    const modalKey = `${state.screen}|${state.journalOpen ? this.journalTab : ""}|${inspectingSpec ? inspectingSpec.uid + ":" + inspectingSpec.questionIndex : ""}`;
    if (modalKey !== this.lastModalKey || state.screen !== this.lastScreen) {
      this.lastModalKey = modalKey;
      this.lastScreen = state.screen;
      this.renderStructure(state, unlockedIds, inspectingSpec, isMuted);
    }
    if (state.screen === "playing") {
      if (this.hudPhaseEl) {
        this.hudPhaseEl.textContent = state.phase === 1 ? "Phase 1: Snorkel Reef" : state.phase === 2 ? "Phase 2: Jungle Spores" : "Phase 3: Escape Balloon!";
      }
      if (this.hudMycoralEl) {
        this.hudMycoralEl.textContent = `Mycoral ${state.mycoralFound}/${state.mycoralTotal}`;
        this.hudMycoralEl.classList.toggle("done", state.mycoralFound >= state.mycoralTotal);
      }
      if (this.hudSporeEl) {
        this.hudSporeEl.textContent = `Spores ${state.sporesFound}/${state.sporesRequired}`;
        this.hudSporeEl.classList.toggle("done", state.sporesFound >= state.sporesRequired);
      }
      if (this.hudObjectiveEl) {
        if (state.phase === 1) {
          this.hudObjectiveEl.innerHTML = "Swim into the <strong>turquoise lagoon</strong> &amp; inspect <strong>4 Mycoral</strong> with your lens";
        } else if (state.phase === 2) {
          this.hudObjectiveEl.innerHTML = "Explore the <strong>jungle &amp; bluffs</strong> to identify <strong>8 fungal spores</strong> (Rain reveals hidden ones!)";
        } else {
          this.hudObjectiveEl.innerHTML = "<strong>Balloon Unlocked!</strong> Head to the <strong>purple mushroom balloon</strong> on the cliffside pad!";
        }
      }
      if (this.hudWeatherEl) {
        this.hudWeatherEl.classList.toggle("rain", state.rainActive);
        this.hudWeatherEl.textContent = state.rainActive ? `Tropical Rain Shower (${Math.ceil(state.rainCountdown)}s) \u2014 Hidden spores sprouted!` : `Sunny Cove (Next rain in ${Math.ceil(state.rainCountdown)}s)`;
      }
      if (this.hudLensBtn) {
        this.hudLensBtn.classList.toggle("active", state.lensActive);
      }
      if (this.hudCrosshairEl) {
        this.hudCrosshairEl.classList.toggle("locked", Boolean(promptInfo?.targetReady));
      }
      if (this.hudPromptEl) {
        if (promptInfo && !inspectingSpec && !state.journalOpen) {
          this.hudPromptEl.style.display = "block";
          this.hudPromptEl.textContent = promptInfo.text;
          this.hudPromptEl.classList.toggle("locked-rain", promptInfo.lockedRain);
        } else {
          this.hudPromptEl.style.display = "none";
        }
      }
      if (this.hudCompassEl) {
        this.hudCompassEl.textContent = compassText;
      }
      if (this.hudToastEl) {
        if (this.toastTimer > 0 && this.toastMsg) {
          this.hudToastEl.style.display = "block";
          this.hudToastEl.textContent = this.toastMsg;
          this.hudToastEl.className = `toast-banner ${this.toastType}`;
        } else {
          this.hudToastEl.style.display = "none";
        }
      }
    }
    if (this.activeScopeCanvas && this.activeScopeMorph) {
      const ctx = this.activeScopeCanvas.getContext("2d");
      if (ctx) {
        drawMorphologyFrame(
          ctx,
          this.activeScopeMorph,
          this.activeScopeCanvas.width,
          this.activeScopeCanvas.height,
          animTime
        );
      }
    }
    for (const item of this.stickerCanvases) {
      const ctx = item.canvas.getContext("2d");
      if (ctx) {
        drawMorphologyFrame(ctx, item.id, item.canvas.width, item.canvas.height, animTime);
      }
    }
  }
  renderStructure(state, unlockedIds, inspectingSpec, isMuted) {
    this.root.innerHTML = "";
    this.activeScopeCanvas = null;
    this.activeScopeMorph = null;
    this.stickerCanvases = [];
    this.hudPhaseEl = null;
    this.hudMycoralEl = null;
    this.hudSporeEl = null;
    this.hudObjectiveEl = null;
    this.hudWeatherEl = null;
    this.hudLensBtn = null;
    this.hudPromptEl = null;
    this.hudCompassEl = null;
    this.hudCrosshairEl = null;
    this.hudToastEl = null;
    if (state.screen === "title") {
      const wrap = document.createElement("div");
      wrap.className = "title-overlay";
      wrap.innerHTML = `
        <div class="title-panel">
          <div class="title-badge">3D Medical Mycology Escape</div>
          <h1 class="title-heading">Mycoral <span>Paradise</span></h1>
          <p class="title-sub">
            Snorkel the bioluminescent turquoise reef and trek the lush cove jungle to classify disguised fungal morphologies, fill your Field Journal, and launch the giant mushroom hot-air balloon!
          </p>
          <div class="title-steps">
            <div class="step-pill"><strong>1. Snorkel Reef</strong>Spot 4 Mycoral hyphae disguised among sea fans</div>
            <div class="step-pill"><strong>2. Jungle Spores</strong>Hunt spores in foliage &amp; tropical rain showers</div>
            <div class="step-pill"><strong>3. Balloon Escape</strong>Inspect with your lens &amp; dodge cheeky crabs</div>
          </div>
          <button id="start-btn" class="btn-primary">Play Game</button>
          <div class="title-controls-note">
            WASD Move &bull; Space/Shift Swim Up/Down &bull; Mouse Look &bull; E / Click Inspect &bull; F Lens &bull; J Journal
          </div>
        </div>
      `;
      this.root.appendChild(wrap);
      wrap.querySelector("#start-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onStart();
      });
      return;
    }
    if (state.screen === "gameover") {
      const mins = Math.floor(state.elapsedSeconds / 60);
      const secs = Math.floor(state.elapsedSeconds % 60);
      const timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;
      const wrap = document.createElement("div");
      wrap.className = "modal-backdrop";
      wrap.innerHTML = `
        <div class="victory-panel">
          <div class="title-badge">Island Escape Complete!</div>
          <h2 class="title-heading" style="font-size:38px">Skyward <span>Mycologist!</span></h2>
          <p class="title-sub" style="margin-bottom:10px">
            Your giant bioluminescent mushroom balloon has lifted off above the sun-bleached coastal bluffs! Every hypha and fungal spore is safely logged in your Field Journal.
          </p>
          <div class="victory-stats">
            <div class="stat-box"><div class="val">${state.score}</div><div class="lbl">Field Score</div></div>
            <div class="stat-box"><div class="val">${unlockedIds.size}/${SPECIMEN_DEFS.length}</div><div class="lbl">Stickers Logged</div></div>
            <div class="stat-box"><div class="val">${timeStr}</div><div class="lbl">Escape Time</div></div>
          </div>
          <button id="restart-btn" class="btn-primary">Explore Cove Again</button>
        </div>
      `;
      this.root.appendChild(wrap);
      wrap.querySelector("#restart-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onRestart();
      });
      return;
    }
    const top = document.createElement("div");
    top.className = "hud-top";
    top.innerHTML = `
      <div class="hud-card hud-progress">
        <div class="hud-phase-title" id="hud-phase">Phase 1: Snorkel Reef</div>
        <div class="hud-counters">
          <span class="hud-counter-badge" id="hud-mycoral">Mycoral 0/4</span>
          <span class="hud-counter-badge" id="hud-spores">Spores 0/8</span>
        </div>
      </div>
      <div class="hud-center-banner">
        <div class="objective-pill" id="hud-obj">Swim into the lagoon &amp; inspect Mycoral</div>
        <div><span class="weather-chip" id="hud-weather">Sunny Cove</span></div>
      </div>
      <div class="hud-actions">
        <button class="hud-btn" id="btn-lens">Lens (F)</button>
        <button class="hud-btn" id="btn-journal">Journal (J)</button>
        <button class="hud-btn" id="btn-mute">${isMuted ? "Sound Off" : "Sound On"}</button>
      </div>
    `;
    this.root.appendChild(top);
    this.hudPhaseEl = top.querySelector("#hud-phase");
    this.hudMycoralEl = top.querySelector("#hud-mycoral");
    this.hudSporeEl = top.querySelector("#hud-spores");
    this.hudObjectiveEl = top.querySelector("#hud-obj");
    this.hudWeatherEl = top.querySelector("#hud-weather");
    this.hudLensBtn = top.querySelector("#btn-lens");
    top.querySelector("#btn-lens")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.cb.onToggleLens();
    });
    top.querySelector("#btn-journal")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.cb.onToggleJournal();
    });
    const muteBtn = top.querySelector("#btn-mute");
    muteBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const m = this.cb.onToggleMute();
      if (muteBtn) muteBtn.textContent = m ? "Sound Off" : "Sound On";
    });
    const toast = document.createElement("div");
    toast.className = "toast-banner";
    toast.style.display = "none";
    this.root.appendChild(toast);
    this.hudToastEl = toast;
    const crosshair = document.createElement("div");
    crosshair.className = "crosshair";
    this.root.appendChild(crosshair);
    this.hudCrosshairEl = crosshair;
    const bottom = document.createElement("div");
    bottom.className = "hud-bottom";
    bottom.innerHTML = `
      <div class="interact-prompt" id="hud-prompt" style="display:none"></div>
      <div class="compass-strip" id="hud-compass">Scanning cove...</div>
    `;
    this.root.appendChild(bottom);
    this.hudPromptEl = bottom.querySelector("#hud-prompt");
    this.hudCompassEl = bottom.querySelector("#hud-compass");
    this.hudPromptEl?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.cb.onInteract();
    });
    if (inspectingSpec) {
      const def = inspectingSpec.def;
      const q = def.questions[inspectingSpec.questionIndex % def.questions.length];
      const choices = getChoicesForSpecimen(def, inspectingSpec.stolenByCrabCount + inspectingSpec.questionIndex * 7);
      const modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.innerHTML = `
        <div class="inspect-panel">
          <div class="scope-frame">
            <div class="scope-ring"><canvas id="scope-canvas" width="210" height="210"></canvas></div>
            <div class="scope-caption">400x Bioluminescent Lens View</div>
          </div>
          <div class="quiz-col">
            <span class="quiz-tag">${def.kind === "mycoral" ? "Reef Mycoral Morphology" : "Jungle Spore Morphology"}</span>
            <h2 class="quiz-question">${q.prompt}</h2>
            <p class="quiz-hint"><strong>Lens Clue:</strong> ${def.microHint}</p>
            <div class="quiz-options">
              ${choices.map(
        (c) => `<button class="quiz-option-btn" data-ans="${c}">${c}</button>`
      ).join("")}
            </div>
            <div class="quiz-close-row">
              <button class="btn-secondary" id="close-inspect">Step Back (Esc)</button>
            </div>
          </div>
        </div>
      `;
      this.root.appendChild(modal);
      this.activeScopeCanvas = modal.querySelector("#scope-canvas");
      this.activeScopeMorph = def.id;
      modal.querySelectorAll(".quiz-option-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const ans = btn.dataset.ans || "";
          this.cb.onAnswerInspection(ans);
        });
      });
      modal.querySelector("#close-inspect")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onCloseInspection();
      });
      return;
    }
    if (state.journalOpen) {
      const filtered = SPECIMEN_DEFS.filter((d) => d.kind === this.journalTab);
      const modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.innerHTML = `
        <div class="journal-book">
          <div class="journal-header">
            <h2 class="journal-title">Field Journal Sticker Book (${unlockedIds.size}/${SPECIMEN_DEFS.length})</h2>
            <div class="journal-tabs">
              <button class="journal-tab ${this.journalTab === "mycoral" ? "active" : ""}" data-tab="mycoral">Reef Mycoral (4)</button>
              <button class="journal-tab ${this.journalTab === "spore" ? "active" : ""}" data-tab="spore">Jungle Spores (10)</button>
            </div>
            <button class="btn-secondary" id="close-journal">Close (J)</button>
          </div>
          <div class="journal-grid" id="journal-grid"></div>
        </div>
      `;
      this.root.appendChild(modal);
      const grid = modal.querySelector("#journal-grid");
      for (const def of filtered) {
        const isUnlocked = unlockedIds.has(def.id);
        const card = document.createElement("div");
        card.className = `sticker-card ${isUnlocked ? "unlocked" : ""} ${this.newlyUnlockedId === def.id ? "new-pop" : ""}`;
        card.innerHTML = `
          <div class="sticker-thumb ${isUnlocked ? "" : "locked"}">
            <canvas width="78" height="78"></canvas>
          </div>
          <div class="sticker-name">${isUnlocked ? def.name : "??? Undiscovered"}</div>
          <div class="sticker-note">${isUnlocked ? def.summary : def.requiresRain ? "Sprouts during tropical rain showers." : "Inspect with your Magnifying Lens."}</div>
        `;
        const canvas = card.querySelector("canvas");
        this.stickerCanvases.push({ canvas, id: def.id });
        grid.appendChild(card);
      }
      modal.querySelectorAll(".journal-tab").forEach((tabBtn) => {
        tabBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.journalTab = tabBtn.dataset.tab === "spore" ? "spore" : "mycoral";
          this.lastModalKey = "";
          this.renderStructure(state, unlockedIds, inspectingSpec, isMuted);
        });
      });
      modal.querySelector("#close-journal")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onCloseJournal();
      });
    }
  }
};

// src/world/Terrain.ts
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
var BALLOON_PAD = { x: 20, z: -2, y: 3.2, radius: 5.2 };
var RAIN_DRUM_POS = { x: -16.5, z: -6 };
var WATER_LEVEL = 0;
var KARST_FORMATIONS = [
  [-26, 42, 7.5, 19, 6.5],
  [27, 45, 8.2, 22, 7.2],
  [-42, 16, 8.5, 21, 10],
  [42, 18, 9, 23, 11],
  [-44, -14, 10.5, 25, 12],
  [44, -12, 10.5, 24, 12],
  [-24, -45, 12, 26, 9],
  [0, -48, 14, 28, 10],
  [26, -44, 12, 25, 9]
];
function getShorelineZ(x) {
  return 6 + 75e-4 * x * x;
}
function getTerrainHeight(x, z) {
  const shoreZ = getShorelineZ(x);
  const distFromShore = z - shoreZ;
  let h = 0;
  if (distFromShore >= 0) {
    const t = Math.min(1, distFromShore / 26);
    h = -4.1 * Math.sin(t * Math.PI * 0.5);
  } else {
    const inland = -distFromShore;
    const beach = 2.6 * (1 - Math.exp(-inland / 10.6));
    const jungleRamp = THREE.MathUtils.smoothstep(inland, 12, 42);
    const jungleLift = 1.8 * jungleRamp * (0.35 + 0.65 * Math.min(1.4, Math.max(0, (inland - 12) / 28)));
    h = beach + jungleLift;
  }
  const seaNoise = Math.sin(x * 0.11 + z * 0.08) * 0.24;
  const landNoise = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.4;
  const seaBlend = THREE.MathUtils.smoothstep(distFromShore, -4.5, 4.5);
  h += THREE.MathUtils.lerp(landNoise, seaNoise, seaBlend);
  let sideNorm = 0;
  const sideDist = Math.abs(x) - 32;
  if (sideDist > 0) {
    const zFade = 1 - THREE.MathUtils.smoothstep(z, 8, 38);
    const st = THREE.MathUtils.clamp(sideDist / 32, 0, 1);
    const rise = THREE.MathUtils.smoothstep(st, 0, 0.55);
    const backSlope = 1 - 0.78 * THREE.MathUtils.smoothstep(st, 0.5, 1);
    sideNorm = rise * backSlope * zFade;
  }
  let backNorm = 0;
  if (z < -35) {
    const backDist = -35 - z;
    const bt = THREE.MathUtils.clamp(backDist / 29, 0, 1);
    const rise = THREE.MathUtils.smoothstep(bt, 0, 0.55);
    const backSlope = 1 - 0.78 * THREE.MathUtils.smoothstep(bt, 0.5, 1);
    backNorm = rise * backSlope;
  }
  if (sideNorm > 0 || backNorm > 0) {
    const rimNorm = 1 - (1 - sideNorm) * (1 - backNorm);
    const hillUndulation = 1 + 0.12 * Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.085 - 0.4);
    h += rimNorm * 7.2 * hillUndulation;
  }
  for (let i = 0; i < KARST_FORMATIONS.length; i++) {
    const [cx, cz, rx, , rz] = KARST_FORMATIONS[i];
    if (cz > 34) continue;
    const nx = (x - cx) / rx;
    const nz = (z - cz) / rz;
    const rNorm = Math.hypot(nx, nz);
    if (rNorm < 1.65) {
      const skirt = 1 - THREE.MathUtils.smoothstep(rNorm, 0.85, 1.65);
      h += skirt * 1.45;
    }
  }
  const dx = x - BALLOON_PAD.x;
  const dz = z - BALLOON_PAD.z;
  const padDist = Math.hypot(dx, dz);
  if (padDist < BALLOON_PAD.radius + 7.5) {
    const blend = 1 - THREE.MathUtils.smoothstep(padDist, BALLOON_PAD.radius + 0.1, BALLOON_PAD.radius + 7.5);
    h = THREE.MathUtils.lerp(h, BALLOON_PAD.y, blend);
  }
  return h;
}
function loadRepeatTexture(loader, path, repeat, isColor) {
  const tex = loader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}
var CoveEnvironment = class {
  group = new THREE.Group();
  cliffMeshes = [];
  terrainMesh;
  waterMesh;
  skyUniforms;
  waterGeo;
  waterBaseY;
  rainLines;
  rainPositions;
  bioMotes;
  bioPositions;
  bubblePoints;
  bubblePositions;
  constructor(scene) {
    this.skyUniforms = {
      uRain: { value: 0 },
      uTime: { value: 0 }
    };
    const texLoader = new THREE.TextureLoader();
    this.buildSkyDome();
    this.buildTerrain(texLoader);
    this.buildKarstCliffs(texLoader);
    this.buildWater(texLoader);
    this.buildParticles();
    scene.add(this.group);
  }
  buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(230, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uRain;
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          // Linear-space colors tuned for ACESFilmicToneMapping + sRGB output
          vec3 sunnyZenith = vec3(0.012, 0.145, 0.58);
          vec3 sunnyHorizon = vec3(0.042, 0.285, 0.72);
          vec3 rainZenith = vec3(0.06, 0.14, 0.24);
          vec3 rainHorizon = vec3(0.18, 0.30, 0.38);
          vec3 zenith = mix(sunnyZenith, rainZenith, uRain);
          vec3 horizon = mix(sunnyHorizon, rainHorizon, uRain);
          vec3 col = mix(horizon, zenith, pow(h, 0.55));

          // Subtle, tightly contained sun disc with minimal glare
          vec3 sunDir = normalize(vec3(0.42, 0.56, 0.55));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(0.85, 0.82, 0.68) * pow(sunDot, 220.0) * 0.12 * (1.0 - uRain * 0.9);
          col += vec3(0.88, 0.85, 0.74) * smoothstep(0.9988, 0.9997, sunDot) * 0.32 * (1.0 - uRain * 0.92);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(sky);
  }
  buildTerrain(loader) {
    const sizeX = 128;
    const sizeZ = 128;
    const segs = 160;
    const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const splats = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    const norm = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const shoreZ = getShorelineZ(x);
      const distSea = z - shoreZ;
      let wSeabed = THREE.MathUtils.smoothstep(distSea, -1.5, 4.5);
      let wJungle = THREE.MathUtils.smoothstep(-distSea, 8, 17);
      let wCliff = THREE.MathUtils.smoothstep(0.78 - ny, 0, 0.28);
      if (y > 5.5) wCliff = Math.max(wCliff, THREE.MathUtils.smoothstep(y, 5.5, 9.5));
      let wSand = Math.max(0, 1 - Math.max(wSeabed, wJungle));
      const baseSum = wSeabed + wSand + wJungle + 1e-4;
      wSeabed /= baseSum;
      wSand /= baseSum;
      wJungle /= baseSum;
      wSeabed *= 1 - wCliff;
      wSand *= 1 - wCliff;
      wJungle *= 1 - wCliff;
      splats[i * 4 + 0] = wSeabed;
      splats[i * 4 + 1] = wSand;
      splats[i * 4 + 2] = wJungle;
      splats[i * 4 + 3] = wCliff;
    }
    geo.setAttribute("aSplat", new THREE.BufferAttribute(splats, 4));
    const texSeabed = loadRepeatTexture(loader, "assets/textures/seabed.png", 18, true);
    const texSand = loadRepeatTexture(loader, "assets/textures/sand.png", 18, true);
    const texJungle = loadRepeatTexture(loader, "assets/textures/jungle_floor.png", 18, true);
    const texLimestone = loadRepeatTexture(loader, "assets/textures/limestone.png", 14, true);
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.88,
      metalness: 0.02,
      map: texSand
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTexSeabed = { value: texSeabed };
      shader.uniforms.uTexSand = { value: texSand };
      shader.uniforms.uTexJungle = { value: texJungle };
      shader.uniforms.uTexLimestone = { value: texLimestone };
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
           attribute vec4 aSplat;
           varying vec4 vSplat;
           varying vec2 vTerrainUv;`
      ).replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
           vSplat = aSplat;
           vTerrainUv = uv * 18.0;`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
           uniform sampler2D uTexSeabed;
           uniform sampler2D uTexSand;
           uniform sampler2D uTexJungle;
           uniform sampler2D uTexLimestone;
           varying vec4 vSplat;
           varying vec2 vTerrainUv;`
      ).replace(
        "#include <map_fragment>",
        `vec4 cSea = texture2D(uTexSeabed, vTerrainUv);
           vec4 cSand = texture2D(uTexSand, vTerrainUv);
           vec4 cJng = texture2D(uTexJungle, vTerrainUv);
           vec4 cLim = texture2D(uTexLimestone, vTerrainUv * 0.8);
           vec4 blended = cSea * vSplat.x + cSand * vSplat.y + cJng * vSplat.z + cLim * vSplat.w;
           diffuseColor *= blended;`
      );
    };
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }
  buildKarstCliffs(loader) {
    const texAlbedo = loadRepeatTexture(loader, "assets/textures/limestone.png", 3, true);
    const texNormal = loadRepeatTexture(loader, "assets/textures/limestone_normal.png", 3, false);
    const texRough = loadRepeatTexture(loader, "assets/textures/limestone_roughness.png", 3, false);
    const cliffMat = new THREE.MeshStandardMaterial({
      map: texAlbedo,
      normalMap: texNormal,
      roughnessMap: texRough,
      roughness: 0.92
    });
    const foliageCapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      emissive: new THREE.Color("#0c4a1a"),
      emissiveIntensity: 0.1,
      roughness: 0.52,
      metalness: 0,
      vertexColors: true
    });
    const shadowLeafCol = new THREE.Color("#08451e");
    const midLeafCol = new THREE.Color("#18a638");
    const sunLeafCol = new THREE.Color("#a4f022");
    const peakLeafCol = new THREE.Color("#d2ff3d");
    const tmpCol = new THREE.Color();
    const makeFoliageGeo = (radius, seed) => {
      const base = new THREE.IcosahedronGeometry(radius, 2);
      const fg = mergeVertices(base, 1e-4);
      base.dispose();
      const fp = fg.attributes.position;
      const colors = new Float32Array(fp.count * 3);
      for (let i = 0; i < fp.count; i++) {
        const vx = fp.getX(i);
        const vy = fp.getY(i);
        const vz = fp.getZ(i);
        const mottle = Math.sin(vx * 1.4 + seed) * Math.cos(vz * 1.3 - seed);
        const bump = 1 + mottle * 0.14;
        fp.setXYZ(i, vx * bump, vy * bump, vz * bump);
        const hRaw = THREE.MathUtils.clamp((vy / Math.max(0.01, radius) + 1) * 0.5, 0, 1);
        const t = THREE.MathUtils.clamp(hRaw * 0.88 + mottle * 0.1 + 0.05, 0, 1);
        if (t < 0.38) {
          tmpCol.copy(shadowLeafCol).lerp(midLeafCol, t / 0.38);
        } else if (t < 0.74) {
          tmpCol.copy(midLeafCol).lerp(sunLeafCol, (t - 0.38) / 0.36);
        } else {
          tmpCol.copy(sunLeafCol).lerp(peakLeafCol, (t - 0.74) / 0.26);
        }
        colors[i * 3 + 0] = tmpCol.r;
        colors[i * 3 + 1] = tmpCol.g;
        colors[i * 3 + 2] = tmpCol.b;
      }
      fg.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      fg.computeVertexNormals();
      return fg;
    };
    KARST_FORMATIONS.forEach(([cx, cz, rx, ry, rz], idx) => {
      const g = new THREE.SphereGeometry(1, 36, 24);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const ux = p.getX(i);
        const uy = p.getY(i);
        const uz = p.getZ(i);
        const horizLen = Math.hypot(ux, uz);
        const dirX = horizLen > 1e-5 ? ux / horizLen : 0;
        const dirZ = horizLen > 1e-5 ? uz / horizLen : 0;
        let baseR;
        if (uy >= 0) {
          baseR = Math.sqrt(Math.max(0, 1 - uy * uy)) * (1 - 0.16 * THREE.MathUtils.smoothstep(uy, 0, 0.85));
        } else {
          const flare = 1 + 0.3 * THREE.MathUtils.smoothstep(-uy, 0, 0.85);
          const capClose = 1 - THREE.MathUtils.smoothstep(-uy, 0.92, 1);
          baseR = flare * capClose;
        }
        const poleFade = Math.min(1, horizLen * 3);
        const strata = (Math.sin(uy * 8.5 + idx * 1.3) * 0.04 + Math.sin(dirX * 3.8 + idx) * Math.cos(dirZ * 3.5 - idx) * 0.11 + Math.sin(dirX * 6.8 - dirZ * 6.2 + uy * 3.6) * 0.035) * poleFade;
        const r = Math.max(0, baseR * (1 + strata));
        const vx = dirX * r * rx;
        const vz = dirZ * r * rz;
        const vy = (0.46 + uy * 0.54 - Math.pow(Math.max(0, -uy), 2) * 0.24) * ry;
        p.setXYZ(i, vx, vy, vz);
      }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, cliffMat);
      const baseY = getTerrainHeight(cx, cz) - 2;
      mesh.position.set(cx, baseY, cz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.cliffMeshes.push(mesh);
      const centerCap = new THREE.Mesh(makeFoliageGeo(rx * 0.54, idx * 1.7), foliageCapMat);
      centerCap.scale.set(1, 0.55, rz / rx);
      centerCap.position.set(cx, baseY + ry * 0.93, cz);
      centerCap.castShadow = true;
      this.group.add(centerCap);
      for (let t = 0; t < 5; t++) {
        const ang = idx * 1.4 + t / 5 * Math.PI * 2;
        const radFrac = 0.36 + t % 2 * 0.14;
        const lobe = new THREE.Mesh(makeFoliageGeo(rx * (0.34 - t % 3 * 0.04), idx * 3.1 + t * 1.7), foliageCapMat);
        lobe.scale.set(1, 0.62, 0.94);
        lobe.position.set(
          cx + Math.cos(ang) * rx * radFrac,
          baseY + ry * (0.87 + t % 2 * 0.06),
          cz + Math.sin(ang) * rz * radFrac
        );
        lobe.castShadow = true;
        this.group.add(lobe);
      }
    });
  }
  buildWater(loader) {
    this.waterGeo = new THREE.PlaneGeometry(180, 128, 64, 48);
    this.waterGeo.rotateX(-Math.PI / 2);
    const pos = this.waterGeo.attributes.position;
    this.waterBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.waterBaseY[i] = pos.getY(i);
    }
    const normalTex = loadRepeatTexture(loader, "assets/textures/seabed_normal.png", 16, false);
    const waterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#22e3d8"),
      emissive: new THREE.Color("#094d5c"),
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.12,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.35, 0.35),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.waterMesh = new THREE.Mesh(this.waterGeo, waterMat);
    this.waterMesh.position.set(0, WATER_LEVEL, 42);
    this.group.add(this.waterMesh);
  }
  buildParticles() {
    const rainCount = 850;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = Math.random() * 22;
      const z = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 6 + 0] = x;
      this.rainPositions[i * 6 + 1] = y;
      this.rainPositions[i * 6 + 2] = z;
      this.rainPositions[i * 6 + 3] = x - 0.15;
      this.rainPositions[i * 6 + 4] = y - 0.85;
      this.rainPositions[i * 6 + 5] = z;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 12514047,
      transparent: true,
      opacity: 0
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.group.add(this.rainLines);
    const bioCount = 180;
    this.bioPositions = new Float32Array(bioCount * 3);
    for (let i = 0; i < bioCount; i++) {
      const x = (Math.random() - 0.5) * 46;
      const z = 10 + Math.random() * 26;
      const y = getTerrainHeight(x, z) + 0.4 + Math.random() * 2.2;
      this.bioPositions[i * 3 + 0] = x;
      this.bioPositions[i * 3 + 1] = Math.min(-0.25, y);
      this.bioPositions[i * 3 + 2] = z;
    }
    const bioGeo = new THREE.BufferGeometry();
    bioGeo.setAttribute("position", new THREE.BufferAttribute(this.bioPositions, 3));
    const bioMat = new THREE.PointsMaterial({
      color: 5832665,
      size: 0.18,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.bioMotes = new THREE.Points(bioGeo, bioMat);
    this.group.add(this.bioMotes);
    const bCount = 110;
    this.bubblePositions = new Float32Array(bCount * 3);
    for (let i = 0; i < bCount; i++) {
      const x = (Math.random() - 0.5) * 40;
      const z = 11 + Math.random() * 22;
      const floor = getTerrainHeight(x, z);
      this.bubblePositions[i * 3 + 0] = x;
      this.bubblePositions[i * 3 + 1] = floor + Math.random() * Math.max(0.5, -floor);
      this.bubblePositions[i * 3 + 2] = z;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(this.bubblePositions, 3));
    const bMat = new THREE.PointsMaterial({
      color: 15138815,
      size: 0.12,
      transparent: true,
      opacity: 0.7,
      depthWrite: false
    });
    this.bubblePoints = new THREE.Points(bGeo, bMat);
    this.group.add(this.bubblePoints);
  }
  update(time, dt, playerX, playerZ, rainFactor) {
    this.skyUniforms.uTime.value = time;
    this.skyUniforms.uRain.value = rainFactor;
    const wPos = this.waterGeo.attributes.position;
    const amp = 0.08 + rainFactor * 0.07;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave = Math.sin(wx * 0.25 + time * 1.9) * Math.cos(wz * 0.22 + time * 1.5) * amp;
      wPos.setY(i, this.waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;
    const rMat = this.rainLines.material;
    rMat.opacity = rainFactor * 0.58;
    this.rainLines.visible = rainFactor > 0.02;
    if (this.rainLines.visible) {
      this.rainLines.position.set(playerX, 0, playerZ);
      const rPos = this.rainLines.geometry.attributes.position;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i + 1] -= dt * 24;
        this.rainPositions[i + 4] -= dt * 24;
        if (this.rainPositions[i + 1] < -1) {
          const ny = 20 + Math.random() * 4;
          this.rainPositions[i + 1] = ny;
          this.rainPositions[i + 4] = ny - 0.85;
        }
      }
      rPos.needsUpdate = true;
    }
    const mPos = this.bioMotes.geometry.attributes.position;
    for (let i = 0; i < this.bioPositions.length; i += 3) {
      this.bioPositions[i + 1] += Math.sin(time * 1.6 + i) * dt * 0.14;
    }
    mPos.needsUpdate = true;
    const bPos = this.bubblePoints.geometry.attributes.position;
    for (let i = 0; i < this.bubblePositions.length; i += 3) {
      this.bubblePositions[i + 1] += dt * 1.25;
      if (this.bubblePositions[i + 1] > -0.1) {
        const floor = getTerrainHeight(this.bubblePositions[i], this.bubblePositions[i + 2]);
        this.bubblePositions[i + 1] = Math.min(-0.4, floor + 0.1);
      }
    }
    bPos.needsUpdate = true;
  }
};

// src/world/WorldEntities.ts
import * as THREE2 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var SPECIMEN_PLACEMENTS = {
  // 4 Underwater Mycoral specimens disguised among sea fans
  true_hyphae: [-11.5, 15.5],
  pseudohyphae: [-3.5, 22.5],
  septated_hyphae: [6.5, 17.5],
  aseptate_hyphae: [13.5, 24.5],
  // 10 Land / Jungle / Bluff Spore specimens
  arthroconidia: [-16, -14.5],
  phialoconidia: [-7, -16.5],
  ascospores: [2.5, -22.5],
  // Rain-sprouting
  basidiospores: [-14, -25.5],
  // Rain-sprouting (mushroom gills!)
  sporangiospores: [-25, -18.5],
  blastoconidia: [9, -21],
  chlamydoconidia: [-1.5, -29],
  zygospore: [13.5, -29.5],
  // Rain-sprouting
  tuberculate_macroconidia: [-21.5, -31],
  spherule: [24, -22.5]
};
var WorldEntities = class {
  group = new THREE2.Group();
  specimens = [];
  balloonGroup = new THREE2.Group();
  lensViewModel = new THREE2.Group();
  crabGroup = new THREE2.Group();
  rainDrumGroup = new THREE2.Group();
  ambientCrabs = [];
  activeStealCrab = {
    active: false,
    timer: 0,
    duration: 1.6,
    startPos: new THREE2.Vector3(),
    targetPos: new THREE2.Vector3()
  };
  loader = new GLTFLoader();
  templates = /* @__PURE__ */ new Map();
  async loadAll(camera, cliffMeshes = []) {
    const paths = [
      "assets/models/mushroom_balloon.glb",
      "assets/models/crab.glb",
      "assets/models/sea_fan.glb",
      "assets/models/palm_tree.glb",
      "assets/models/palm_tree_lean.glb",
      "assets/models/rainforest_tree_a.glb",
      "assets/models/rainforest_tree_b.glb",
      "assets/models/cliff_shrub.glb",
      "assets/models/magic_mushroom.glb",
      "assets/models/tropical_fern.glb",
      "assets/models/magnifying_lens.glb",
      "assets/models/mycoral_true.glb",
      "assets/models/mycoral_pseudo.glb",
      "assets/models/mycoral_septate.glb",
      "assets/models/mycoral_aseptate.glb"
    ];
    await Promise.all(
      paths.map(async (p) => {
        try {
          const gltf = await this.loader.loadAsync(p);
          gltf.scene.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          this.templates.set(p, gltf.scene);
        } catch (err) {
          console.warn("Failed to load GLB:", p, err);
        }
      })
    );
    this.placeBalloon();
    this.placeLensViewModel(camera);
    this.placeCrab();
    this.placeRainDrum();
    this.populateCoveFloraAndCorals(cliffMeshes);
    this.populateSpecimens();
  }
  cloneTemplate(path) {
    const tpl = this.templates.get(path);
    return tpl ? tpl.clone(true) : new THREE2.Group();
  }
  placeBalloon() {
    const model = this.cloneTemplate("assets/models/mushroom_balloon.glb");
    const box = new THREE2.Box3().setFromObject(model);
    if (!box.isEmpty()) {
      model.position.y -= box.min.y;
    }
    this.balloonGroup.add(model);
    const padMesh = new THREE2.Mesh(
      new THREE2.CylinderGeometry(BALLOON_PAD.radius, BALLOON_PAD.radius + 0.8, 0.45, 24),
      new THREE2.MeshStandardMaterial({ color: "#e6d6b8", roughness: 0.85 })
    );
    padMesh.position.set(BALLOON_PAD.x, BALLOON_PAD.y - 0.15, BALLOON_PAD.z);
    padMesh.receiveShadow = true;
    this.group.add(padMesh);
    const light = new THREE2.PointLight(9240366, 2.5, 22, 1.5);
    light.position.set(0, 4.5, 0);
    this.balloonGroup.add(light);
    this.balloonGroup.position.set(BALLOON_PAD.x, BALLOON_PAD.y + 0.05, BALLOON_PAD.z);
    this.group.add(this.balloonGroup);
  }
  placeLensViewModel(camera) {
    const model = this.cloneTemplate("assets/models/magnifying_lens.glb");
    model.scale.setScalar(0.76);
    this.lensViewModel.add(model);
    this.lensViewModel.position.set(0.36, -0.32, -0.52);
    this.lensViewModel.rotation.set(0.18, -0.28, 0.1);
    camera.add(this.lensViewModel);
  }
  placeCrab() {
    const model = this.cloneTemplate("assets/models/crab.glb");
    model.scale.setScalar(1.35);
    this.crabGroup.add(model);
    this.crabGroup.visible = false;
    this.group.add(this.crabGroup);
    const spots = [
      [-12, 5.2, 0.2],
      [6, 5.6, 2.1],
      [14, 4.8, 4]
    ];
    for (const [cx, cz, phase] of spots) {
      const m = this.cloneTemplate("assets/models/crab.glb");
      m.scale.setScalar(0.85);
      m.position.set(cx, getTerrainHeight(cx, cz), cz);
      this.group.add(m);
      this.ambientCrabs.push({ mesh: m, cx, cz, phase });
    }
  }
  placeRainDrum() {
    const y = getTerrainHeight(RAIN_DRUM_POS.x, RAIN_DRUM_POS.z);
    const pedestal = new THREE2.Mesh(
      new THREE2.CylinderGeometry(0.62, 0.78, 0.85, 16),
      new THREE2.MeshStandardMaterial({ color: "#8a5a36", roughness: 0.75 })
    );
    pedestal.position.y = 0.42;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    const drumHead = new THREE2.Mesh(
      new THREE2.CylinderGeometry(0.56, 0.56, 0.14, 16),
      new THREE2.MeshStandardMaterial({
        color: "#3ad6ff",
        emissive: "#1488cc",
        emissiveIntensity: 0.65,
        roughness: 0.25
      })
    );
    drumHead.position.y = 0.88;
    const ring = new THREE2.Mesh(
      new THREE2.TorusGeometry(0.75, 0.05, 8, 24),
      new THREE2.MeshStandardMaterial({ color: "#ffbe3b", emissive: "#ffbe3b", emissiveIntensity: 0.35 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.92;
    this.rainDrumGroup.add(pedestal, drumHead, ring);
    this.rainDrumGroup.position.set(RAIN_DRUM_POS.x, y, RAIN_DRUM_POS.z);
    this.group.add(this.rainDrumGroup);
  }
  isFloraSpotClear(x, z, minSpecDist = 3.5) {
    if (Math.hypot(x - BALLOON_PAD.x, z - BALLOON_PAD.z) < BALLOON_PAD.radius + 2.6) return false;
    if (Math.hypot(x - RAIN_DRUM_POS.x, z - RAIN_DRUM_POS.z) < 3.8) return false;
    if (Math.hypot(x - -11, z - -4.5) < 4) return false;
    for (const [sx, sz] of Object.values(SPECIMEN_PLACEMENTS)) {
      if (Math.hypot(x - sx, z - sz) < minSpecDist) return false;
    }
    return true;
  }
  populateCoveFloraAndCorals(cliffMeshes) {
    const palmSpots = [
      // [x, z, scale, useStrongLean, angleJitter]
      [-28, 4.2, 1.08, true, 0.15],
      [-22.5, -0.2, 0.98, false, -0.22],
      [-16.8, -1.6, 1.04, true, 0.28],
      [-14.2, -9.8, 1.06, false, -0.18],
      [-6.8, -8.4, 1.12, true, 0.12],
      [1.2, -7.2, 1.04, false, -0.25],
      [5.8, -9.5, 1.1, true, 0.18],
      [11.8, -13.2, 1.02, false, -0.14],
      [27.8, 2.2, 1.08, true, -0.2],
      [29.6, -6.2, 1.14, false, 0.22],
      [-29.8, -9.2, 1.12, true, -0.15]
    ];
    for (const [x, z, sc, strongLean, jitter] of palmSpots) {
      if (!this.isFloraSpotClear(x, z, 3)) continue;
      const modelPath = strongLean ? "assets/models/palm_tree_lean.glb" : "assets/models/palm_tree.glb";
      const palm = this.cloneTemplate(modelPath);
      palm.scale.setScalar(sc);
      const dx = 0 - x;
      const dz = 14 - z;
      palm.rotation.y = Math.atan2(-dz, dx) + jitter;
      palm.position.set(x, getTerrainHeight(x, z) - 0.16, z);
      palm.traverse((c) => {
        if (c.isMesh) {
          c.receiveShadow = false;
        }
      });
      this.group.add(palm);
    }
    const rainforestClusters = [
      // [cx, cz, treeCount, spreadRadius]
      [-31, -15, 3, 4.2],
      [-29, -25, 3, 4.4],
      [-26, -34, 4, 4.8],
      [-18, -35, 3, 4.5],
      [-10, -34, 4, 4.8],
      [-2, -36, 3, 4.6],
      [7, -35, 4, 4.8],
      [16, -35, 4, 4.8],
      [25, -32, 3, 4.6],
      [31, -24, 3, 4.5],
      [30, -14, 3, 4.2],
      [33, -4, 2, 3.5],
      [-21, -11, 2, 3.4],
      [-11, -20, 2, 3.4],
      [-1, -15, 2, 3.6],
      [6, -14, 2, 3.5],
      [15, -17, 2, 3.5],
      [-19, -28, 2, 3.6],
      [-6, -26, 2, 3.6],
      [7, -26, 2, 3.6],
      [20, -27, 2, 3.5]
    ];
    const placedRainforest = [];
    rainforestClusters.forEach(([cx, cz, count, spread], cIdx) => {
      for (let i = 0; i < count; i++) {
        const ang = cIdx * 1.7 + i / count * Math.PI * 2 + 0.35;
        const r = i === 0 ? spread * 0.25 : spread * (0.65 + i % 2 * 0.28);
        const tx = cx + Math.cos(ang) * r;
        const tz = cz + Math.sin(ang) * r;
        if (!this.isFloraSpotClear(tx, tz, 3.6)) continue;
        if (placedRainforest.some(([px, pz]) => Math.hypot(tx - px, tz - pz) < 4.1)) continue;
        placedRainforest.push([tx, tz]);
        const useTall = (cIdx + i) % 2 === 1;
        const tree = this.cloneTemplate(
          useTall ? "assets/models/rainforest_tree_b.glb" : "assets/models/rainforest_tree_a.glb"
        );
        const sc = 0.88 + (cIdx * 7 + i * 3) % 5 * 0.09;
        tree.scale.setScalar(sc);
        tree.rotation.y = (cIdx * 2.1 + i * 1.4) % (Math.PI * 2);
        tree.position.set(tx, getTerrainHeight(tx, tz) - 0.22, tz);
        tree.traverse((c) => {
          if (c.isMesh) {
            c.receiveShadow = false;
          }
        });
        this.group.add(tree);
      }
    });
    if (cliffMeshes.length > 0) {
      cliffMeshes.forEach((m) => m.updateMatrixWorld(true));
      const raycaster = new THREE2.Raycaster();
      const rayOrigin = new THREE2.Vector3();
      const rayTarget = new THREE2.Vector3();
      const rayDir = new THREE2.Vector3();
      const normalMat = new THREE2.Matrix3();
      const worldNormal = new THREE2.Vector3();
      KARST_FORMATIONS.forEach(([cx, cz, rx, ry, rz], idx) => {
        const cliffMesh = cliffMeshes[idx];
        if (!cliffMesh) return;
        const baseY = getTerrainHeight(cx, cz) - 2;
        const coveAngle = Math.atan2(2 - cz, 0 - cx);
        normalMat.getNormalMatrix(cliffMesh.matrixWorld);
        for (let s = 0; s < 7; s++) {
          const offsetAng = (s - 3) / 3.2 * 2.15 + Math.sin(idx * 2.3 + s) * 0.14;
          const ang = coveAngle + offsetAng;
          const outX = Math.cos(ang);
          const outZ = Math.sin(ang);
          rayOrigin.set(cx + outX * rx * 1.45, baseY + ry * 0.9, cz + outZ * rz * 1.45);
          rayTarget.set(cx, baseY + ry * 0.74, cz);
          rayDir.copy(rayTarget).sub(rayOrigin).normalize();
          raycaster.set(rayOrigin, rayDir);
          const hits = raycaster.intersectObject(cliffMesh, false);
          if (hits.length > 0 && hits[0].point.y > 2.5) {
            const hit = hits[0];
            if (hit.face) {
              worldNormal.copy(hit.face.normal).applyMatrix3(normalMat).normalize();
            } else {
              worldNormal.set(outX, 0.2, outZ).normalize();
            }
            const shrub = this.cloneTemplate("assets/models/cliff_shrub.glb");
            const sc = 1.35 + (idx + s) % 3 * 0.28;
            shrub.scale.setScalar(sc);
            shrub.position.copy(hit.point).addScaledVector(worldNormal, -0.34);
            shrub.rotation.y = Math.atan2(worldNormal.x, worldNormal.z);
            shrub.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = false;
                c.receiveShadow = false;
              }
            });
            this.group.add(shrub);
          }
        }
      });
    }
    const fanSpots = [
      [-16, 14, 1.1, 0.4, "#ff6b78"],
      [-9, 19, 1.3, 1.6, "#ff8e53"],
      [-2, 15, 1, 2.5, "#ff5d9e"],
      [5, 22, 1.35, 0.9, "#32d9c8"],
      [12, 16, 1.2, 3.1, "#ff6b78"],
      [18, 24, 1.25, 1.2, "#b07cff"],
      [-19, 25, 1.4, 2.2, "#ff9f43"],
      [-5, 27, 1.2, 0.1, "#ff5d9e"],
      [8, 29, 1.3, 4, "#ff6b78"],
      [0, 21, 1.15, 1.9, "#48dbfb"],
      [-13, 29, 1.1, 0.7, "#ff7f50"],
      [15, 19, 1.05, 2.8, "#2ed573"]
    ];
    for (const [x, z, sc, rot, hex] of fanSpots) {
      const fan = this.cloneTemplate("assets/models/sea_fan.glb");
      fan.scale.setScalar(sc);
      fan.rotation.y = rot;
      fan.position.set(x, getTerrainHeight(x, z) - 0.08, z);
      fan.traverse((c) => {
        if (c.isMesh) {
          const mat = c.material.clone();
          mat.color.set(hex);
          c.material = mat;
        }
      });
      this.group.add(fan);
    }
    const fernSpots = [
      [-20, -13, 1.2],
      [-11, -16, 1],
      [-3, -19, 1.3],
      [6, -18, 1.15],
      [14, -19, 1.25],
      [-24, -26, 1.35],
      [-12, -30, 1.2],
      [3, -31, 1.4],
      [21, -28, 1.25],
      [-6, -24, 1.1]
    ];
    for (const [x, z, sc] of fernSpots) {
      const fern = this.cloneTemplate("assets/models/tropical_fern.glb");
      fern.scale.setScalar(sc);
      fern.rotation.y = x * 0.7;
      fern.position.set(x, getTerrainHeight(x, z) - 0.06, z);
      this.group.add(fern);
    }
  }
  populateSpecimens() {
    SPECIMEN_DEFS.forEach((def, idx) => {
      const [x, z] = SPECIMEN_PLACEMENTS[def.id];
      const y = getTerrainHeight(x, z);
      const root = new THREE2.Group();
      root.position.set(x, y, z);
      const disguiseGroup = new THREE2.Group();
      const specimenMesh = new THREE2.Group();
      if (def.kind === "mycoral") {
        const model = this.cloneTemplate(def.modelFile || "assets/models/mycoral_true.glb");
        model.scale.setScalar(1.25);
        specimenMesh.add(model);
        const fanA = this.cloneTemplate("assets/models/sea_fan.glb");
        fanA.scale.setScalar(0.95);
        fanA.position.set(-0.55, -0.05, 0.25);
        fanA.rotation.y = 0.7;
        const fanB = this.cloneTemplate("assets/models/sea_fan.glb");
        fanB.scale.setScalar(0.85);
        fanB.position.set(0.5, -0.05, -0.2);
        fanB.rotation.y = -0.9;
        disguiseGroup.add(fanA, fanB);
      } else {
        const hostPath = def.habitat === "mushroom" ? "assets/models/magic_mushroom.glb" : "assets/models/tropical_fern.glb";
        const host = this.cloneTemplate(hostPath);
        host.scale.setScalar(def.habitat === "mushroom" ? 1.35 : 1.25);
        disguiseGroup.add(host);
        const sporeOrb = new THREE2.Mesh(
          new THREE2.IcosahedronGeometry(0.28, 1),
          new THREE2.MeshStandardMaterial({
            color: def.tintHex,
            emissive: def.tintHex,
            emissiveIntensity: 0.65,
            roughness: 0.25
          })
        );
        sporeOrb.position.set(0, def.habitat === "mushroom" ? 1.15 : 0.72, 0);
        specimenMesh.add(sporeOrb);
      }
      const ringGeo = new THREE2.RingGeometry(0.55, 0.74, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE2.MeshBasicMaterial({
        color: def.tintHex,
        side: THREE2.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      const beaconRing = new THREE2.Mesh(ringGeo, ringMat);
      beaconRing.position.y = 0.08;
      const beaconLight = new THREE2.PointLight(new THREE2.Color(def.tintHex), 1.4, 7.5, 1.8);
      beaconLight.position.set(0, 1, 0);
      root.add(disguiseGroup, specimenMesh, beaconRing, beaconLight);
      this.group.add(root);
      this.specimens.push({
        uid: def.id,
        def,
        questionIndex: idx % def.questions.length,
        collected: false,
        stolenByCrabCount: 0,
        x,
        y,
        z,
        baseX: x,
        baseZ: z,
        group: root,
        beaconRing,
        beaconLight,
        disguiseGroup,
        specimenMesh
      });
    });
  }
  triggerCrabSteal(spec) {
    const angle = (spec.stolenByCrabCount + 1) * 1.9;
    const newX = spec.baseX + Math.cos(angle) * 4.2;
    const newZ = spec.baseZ + Math.sin(angle) * 4.2;
    const newY = getTerrainHeight(newX, newZ);
    this.activeStealCrab.startPos.set(spec.x + 3.2, spec.y, spec.z + 2.4);
    this.activeStealCrab.targetPos.set(newX, newY, newZ);
    this.activeStealCrab.timer = 0;
    this.activeStealCrab.active = true;
    this.crabGroup.position.copy(this.activeStealCrab.startPos);
    this.crabGroup.visible = true;
    spec.x = newX;
    spec.y = newY;
    spec.z = newZ;
    spec.group.position.set(newX, newY, newZ);
    spec.stolenByCrabCount += 1;
    spec.questionIndex = (spec.questionIndex + 1) % spec.def.questions.length;
  }
  resetAllSpecimens() {
    this.specimens.forEach((s, idx) => {
      s.collected = false;
      s.stolenByCrabCount = 0;
      s.questionIndex = idx % s.def.questions.length;
      s.x = s.baseX;
      s.z = s.baseZ;
      s.y = getTerrainHeight(s.x, s.z);
      s.group.position.set(s.x, s.y, s.z);
      s.beaconRing.visible = true;
      s.beaconLight.intensity = 1.4;
      s.specimenMesh.visible = true;
    });
    this.balloonGroup.position.set(BALLOON_PAD.x, BALLOON_PAD.y + 0.05, BALLOON_PAD.z);
    this.balloonGroup.rotation.set(0, 0, 0);
  }
  update(time, dt, rainFactor, lensActive, phase, balloonLiftoffT) {
    const targetY = lensActive ? -0.18 : -0.32;
    const targetX = lensActive ? 0.18 : 0.36;
    const targetZ = lensActive ? -0.44 : -0.52;
    this.lensViewModel.position.lerp(
      new THREE2.Vector3(
        targetX + Math.sin(time * 2.2) * 5e-3,
        targetY + Math.cos(time * 3.1) * 6e-3,
        targetZ
      ),
      Math.min(1, dt * 10)
    );
    const drumRing = this.rainDrumGroup.children[2];
    if (drumRing) {
      drumRing.rotation.z = time * 1.4;
    }
    for (const spec of this.specimens) {
      if (spec.collected) {
        spec.beaconRing.visible = false;
        spec.beaconLight.intensity = 0;
        spec.specimenMesh.scale.lerp(new THREE2.Vector3(0.01, 0.01, 0.01), Math.min(1, dt * 8));
        continue;
      }
      const rainReady = !spec.def.requiresRain || rainFactor > 0.45;
      const targetScale = rainReady ? lensActive ? 1.18 : 1 : 0.25;
      spec.specimenMesh.scale.lerp(
        new THREE2.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, dt * 6)
      );
      spec.specimenMesh.rotation.y = Math.sin(time * 1.2 + spec.x) * 0.25;
      const phaseMatch = phase === 1 && spec.def.kind === "mycoral" || phase >= 2 && spec.def.kind === "spore";
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.8 + spec.x);
      spec.beaconRing.scale.setScalar(0.92 + pulse * 0.16 + (lensActive ? 0.15 : 0));
      const ringMat = spec.beaconRing.material;
      ringMat.opacity = rainReady ? lensActive ? 0.92 : phaseMatch ? 0.65 : 0.3 : 0.18;
      spec.beaconLight.intensity = rainReady ? lensActive ? 2.6 : 1.3 + pulse * 0.5 : 0.25;
    }
    if (this.activeStealCrab.active) {
      this.activeStealCrab.timer += dt;
      const t = Math.min(1, this.activeStealCrab.timer / this.activeStealCrab.duration);
      this.crabGroup.position.lerpVectors(
        this.activeStealCrab.startPos,
        this.activeStealCrab.targetPos,
        t
      );
      this.crabGroup.position.y += Math.abs(Math.sin(t * Math.PI * 6)) * 0.22;
      this.crabGroup.rotation.y = Math.sin(t * 28) * 0.28;
      if (t >= 1) {
        this.activeStealCrab.active = false;
        this.crabGroup.visible = false;
      }
    }
    for (const c of this.ambientCrabs) {
      const sx = c.cx + Math.sin(time * 0.9 + c.phase) * 2.2;
      const sz = c.cz + Math.cos(time * 0.45 + c.phase) * 0.6;
      c.mesh.position.set(sx, getTerrainHeight(sx, sz), sz);
      c.mesh.rotation.y = Math.cos(time * 0.9 + c.phase) > 0 ? 0.2 : -0.2;
    }
    if (balloonLiftoffT > 0) {
      const lift = Math.pow(balloonLiftoffT, 1.35) * 34;
      this.balloonGroup.position.set(
        BALLOON_PAD.x + Math.sin(balloonLiftoffT * 3) * 1.4,
        BALLOON_PAD.y + 0.05 + lift,
        BALLOON_PAD.z + balloonLiftoffT * 10
      );
      this.balloonGroup.rotation.y = balloonLiftoffT * 0.9;
    } else {
      this.balloonGroup.position.y = BALLOON_PAD.y + 0.05 + Math.sin(time * 1.3) * 0.12;
      this.balloonGroup.rotation.y = Math.sin(time * 0.4) * 0.08;
    }
  }
};

// src/Game.ts
var SPORES_REQUIRED_TO_ESCAPE = 8;
var DRY_DURATION = 34;
var RAIN_DURATION = 20;
var MycoralGame = class {
  canvas;
  renderer;
  scene;
  camera;
  composer;
  bloomPass;
  timer = new THREE3.Timer();
  sunLight;
  hemiLight;
  fog;
  env;
  entities;
  sound = new SoundManager();
  ui;
  underwaterEl = document.getElementById("underwater-vignette");
  rainEl = document.getElementById("rain-vignette");
  lensEl = document.getElementById("lens-vignette");
  screen = "title";
  paused = false;
  score = 0;
  crabSteals = 0;
  elapsedSeconds = 0;
  animTime = 0;
  rainActive = false;
  rainCountdown = 26;
  rainFactor = 0;
  lensActive = false;
  journalOpen = false;
  inspectingSpec = null;
  balloonLiftoffTimer = -1;
  unlockedIds = /* @__PURE__ */ new Set();
  profile = { bestTimeSeconds: null, bestScore: 0, unlockedStickers: [] };
  // Player state
  playerPos = new THREE3.Vector3(-4, 2.2, 0.5);
  playerVel = new THREE3.Vector3();
  yaw = -0.35;
  // Facing lagoon & cliffside balloon sightline
  pitch = -0.05;
  underwater = false;
  onGround = true;
  // Input state
  keys = /* @__PURE__ */ new Set();
  pointerLocked = false;
  isDraggingLook = false;
  lastPointerX = 0;
  lastPointerY = 0;
  nearestTarget = null;
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.renderer = new THREE3.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.fog = new THREE3.FogExp2(4169960, 16e-4);
    this.scene.fog = this.fog;
    const w = this.canvas.parentElement?.clientWidth || window.innerWidth;
    const h = this.canvas.parentElement?.clientHeight || window.innerHeight;
    this.camera = new THREE3.PerspectiveCamera(70, w / h, 0.1, 320);
    this.camera.rotation.order = "YXZ";
    this.scene.add(this.camera);
    this.hemiLight = new THREE3.HemisphereLight(13826047, 2249770, 1.18);
    this.scene.add(this.hemiLight);
    this.sunLight = new THREE3.DirectionalLight(16772024, 3.15);
    this.sunLight.position.set(28, 38, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.camera.left = -38;
    this.sunLight.shadow.camera.right = 38;
    this.sunLight.shadow.camera.top = 38;
    this.sunLight.shadow.camera.bottom = -38;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE3.Vector2(w, h), 0.18, 0.45, 0.92);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.env = new CoveEnvironment(this.scene);
    this.entities = new WorldEntities();
    this.scene.add(this.entities.group);
    this.ui = new OverlayUI(uiRoot, {
      onStart: () => this.startGame(),
      onRestart: () => this.startGame(),
      onToggleLens: () => this.toggleLens(),
      onToggleJournal: () => this.toggleJournal(),
      onToggleMute: () => this.sound.toggleMute(),
      onInteract: () => this.handleInteract(),
      onAnswerInspection: (ans) => this.answerInspection(ans),
      onCloseInspection: () => this.closeInspection(),
      onCloseJournal: () => this.closeJournal()
    });
    this.bindEvents();
    this.handleResize();
    this.registerWindowHandle();
  }
  async init() {
    this.resetPlayerToSpawn();
    this.updateCameraTransform();
    this.stepSimulation(0.016);
    this.composer.render();
    requestAnimationFrame((t) => this.loop(t));
    this.profile = await loadProfile();
    await this.entities.loadAll(this.camera, this.env.cliffMeshes);
  }
  resetPlayerToSpawn() {
    const sx = -11;
    const sz = -4.5;
    this.playerPos.set(sx, getTerrainHeight(sx, sz) + 1.65, sz);
    this.playerVel.set(0, 0, 0);
    this.yaw = -2.32;
    this.pitch = -0.02;
    this.underwater = false;
    this.onGround = true;
  }
  startGame() {
    this.sound.unlockAndStart();
    this.screen = "playing";
    this.score = 0;
    this.crabSteals = 0;
    this.elapsedSeconds = 0;
    this.rainActive = false;
    this.rainCountdown = 24;
    this.rainFactor = 0;
    this.lensActive = false;
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.balloonLiftoffTimer = -1;
    this.unlockedIds.clear();
    this.entities.resetAllSpecimens();
    this.resetPlayerToSpawn();
    this.sound.setZone("sunny");
    this.ui.showToast("Welcome to the cove! Walk into the turquoise lagoon to snorkel for 4 Mycoral.", "info", 4.5);
    this.syncTouchControls();
  }
  toggleLens() {
    if (this.screen !== "playing" || this.inspectingSpec || this.journalOpen) return;
    this.lensActive = !this.lensActive;
    this.sound.playSfx("lens");
  }
  toggleJournal() {
    if (this.screen !== "playing" || this.inspectingSpec) return;
    this.journalOpen = !this.journalOpen;
    if (this.journalOpen && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }
  closeJournal() {
    this.journalOpen = false;
    this.syncTouchControls();
  }
  closeInspection() {
    this.inspectingSpec = null;
    this.syncTouchControls();
  }
  handleInteract() {
    if (this.screen !== "playing" || this.journalOpen || this.inspectingSpec || this.balloonLiftoffTimer >= 0) {
      return;
    }
    if (!this.nearestTarget) return;
    if (this.nearestTarget.type === "drum") {
      this.toggleRain(true);
      this.sound.playSfx("chime");
      this.ui.showToast("Rain Drum struck! Tropical rain clouds gather over the jungle!", "info", 3.5);
      return;
    }
    if (this.nearestTarget.type === "balloon") {
      if (this.isBalloonUnlocked()) {
        this.triggerBalloonLiftoff();
      } else {
        this.ui.showToast(
          `Balloon locked! Collect ${this.getMycoralCount()}/4 Mycoral & ${this.getSporeCount()}/${SPORES_REQUIRED_TO_ESCAPE} Spores first.`,
          "info",
          3.2
        );
      }
      return;
    }
    if (this.nearestTarget.type === "specimen") {
      const spec = this.nearestTarget.spec;
      if (spec.def.requiresRain && !this.rainActive) {
        this.ui.showToast(
          "This spore is dormant in dry sun! Wait for a tropical rain shower or strike the Beach Rain Drum.",
          "info",
          3.8
        );
        return;
      }
      this.openInspection(spec);
    }
  }
  openInspection(spec) {
    this.inspectingSpec = spec;
    this.lensActive = true;
    this.sound.playSfx("lens");
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }
  answerInspection(answer) {
    if (!this.inspectingSpec) return false;
    const spec = this.inspectingSpec;
    const isCorrect = answer === spec.def.name;
    this.inspectingSpec = null;
    if (isCorrect) {
      spec.collected = true;
      this.unlockedIds.add(spec.def.id);
      this.score += spec.def.kind === "mycoral" ? 150 : 120;
      this.sound.playSfx("chime");
      setTimeout(() => this.sound.playSfx("sticker"), 240);
      this.ui.markNewSticker(spec.def.id);
      const mCount = this.getMycoralCount();
      const sCount = this.getSporeCount();
      if (spec.def.kind === "mycoral" && mCount === 4 && sCount < SPORES_REQUIRED_TO_ESCAPE) {
        this.ui.showToast(
          `Logged ${spec.def.name}! Phase 1 complete \u2014 trek up the beach into the jungle for Fungal Spores!`,
          "success",
          4.8
        );
      } else if (this.isBalloonUnlocked() && this.getPhase() === 3) {
        this.ui.showToast(
          `Logged ${spec.def.name}! Giant Mushroom Balloon unlocked on the cliffside launch pad!`,
          "success",
          5
        );
      } else {
        this.ui.showToast(
          `Correct! ${spec.def.name} sticker added to your Field Journal (+${spec.def.kind === "mycoral" ? 150 : 120} pts).`,
          "success",
          3.4
        );
      }
      const merged = Array.from(/* @__PURE__ */ new Set([...this.profile.unlockedStickers, ...this.unlockedIds]));
      this.profile.unlockedStickers = merged;
      this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
      void saveProfile(this.profile);
    } else {
      this.crabSteals += 1;
      this.score = Math.max(0, this.score - 20);
      this.sound.playSfx("crab");
      this.entities.triggerCrabSteal(spec);
      this.ui.showToast(
        `Snip-snap! Not quite "${answer}" \u2014 a playful reef crab swiped that specimen to a nearby spot!`,
        "crab",
        4.2
      );
    }
    this.syncTouchControls();
    return isCorrect;
  }
  triggerBalloonLiftoff() {
    if (this.balloonLiftoffTimer >= 0) return;
    this.balloonLiftoffTimer = 0;
    this.sound.playSfx("balloon");
    this.ui.showToast("Burner lit! Rising into the archipelagic skies aboard the Mushroom Balloon!", "success", 4.5);
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }
  toggleRain(forceOn) {
    const next = forceOn !== void 0 ? forceOn : !this.rainActive;
    this.rainActive = next;
    this.rainCountdown = next ? RAIN_DURATION : DRY_DURATION;
    if (!this.underwater) {
      this.sound.setZone(this.rainActive ? "rain" : "sunny");
    }
  }
  getMycoralCount() {
    return this.entities.specimens.filter((s) => s.def.kind === "mycoral" && s.collected).length;
  }
  getSporeCount() {
    return this.entities.specimens.filter((s) => s.def.kind === "spore" && s.collected).length;
  }
  isBalloonUnlocked() {
    return this.getMycoralCount() >= 4 && this.getSporeCount() >= SPORES_REQUIRED_TO_ESCAPE;
  }
  getPhase() {
    if (this.getMycoralCount() < 4) return 1;
    if (!this.isBalloonUnlocked()) return 2;
    return 3;
  }
  syncTouchControls() {
    if (this.screen !== "playing" || this.journalOpen || this.inspectingSpec || this.balloonLiftoffTimer >= 0) {
      setTouchControls(null);
      return;
    }
    setTouchControls({
      dpad: "wasd",
      a: { label: "Up", key: "Space" },
      b: { label: "Inspect", key: "KeyE" },
      x: { label: "Lens", key: "KeyF" },
      y: { label: "Journal", key: "KeyJ" },
      look: (dx, dy) => {
        this.yaw -= dx * 4e-3;
        this.pitch = THREE3.MathUtils.clamp(this.pitch - dy * 4e-3, -1.35, 1.35);
      }
    });
  }
  bindEvents() {
    window.addEventListener("resize", () => this.handleResize());
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.addEventListener("keydown", (e) => {
      if (this.screen !== "playing") return;
      this.keys.add(e.code);
      if (e.code === "KeyF" && !e.repeat) {
        this.toggleLens();
      } else if ((e.code === "KeyJ" || e.code === "Tab") && !e.repeat) {
        e.preventDefault();
        this.toggleJournal();
      } else if (e.code === "KeyE" && !e.repeat) {
        this.handleInteract();
      } else if (e.code === "Escape") {
        if (this.inspectingSpec) this.closeInspection();
        else if (this.journalOpen) this.closeJournal();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    document.addEventListener("pointerlockchange", () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });
    this.canvas.addEventListener("mousedown", (e) => {
      this.sound.unlockAndStart();
      if (this.screen !== "playing" || this.journalOpen || this.inspectingSpec) return;
      if (e.button === 2) {
        this.toggleLens();
        return;
      }
      if (e.button === 0) {
        if (this.nearestTarget && this.pointerLocked) {
          this.handleInteract();
          return;
        }
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        if (!this.pointerLocked && this.canvas.requestPointerLock) {
          try {
            this.canvas.requestPointerLock();
          } catch {
          }
        }
      }
    });
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("mouseup", () => {
      this.isDraggingLook = false;
    });
    window.addEventListener("mousemove", (e) => {
      if (this.screen !== "playing" || this.journalOpen || this.inspectingSpec) return;
      if (this.pointerLocked) {
        this.yaw -= e.movementX * 24e-4;
        this.pitch = THREE3.MathUtils.clamp(this.pitch - e.movementY * 24e-4, -1.35, 1.35);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.yaw -= dx * 42e-4;
        this.pitch = THREE3.MathUtils.clamp(this.pitch - dy * 42e-4, -1.35, 1.35);
      }
    });
  }
  handleResize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent?.clientWidth || window.innerWidth);
    const h = Math.max(240, parent?.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }
  pollGamepad(dt) {
    let moveX = 0;
    let moveZ = 0;
    let vertical = 0;
    try {
      const pads = navigator.getGamepads?.() || [];
      const pad = pads[0];
      if (!pad) return { moveX, moveZ, vertical };
      const dead = 0.16;
      if (Math.abs(pad.axes[0] || 0) > dead) moveX = pad.axes[0];
      if (Math.abs(pad.axes[1] || 0) > dead) moveZ = -pad.axes[1];
      if (Math.abs(pad.axes[2] || 0) > dead) this.yaw -= pad.axes[2] * dt * 2.2;
      if (Math.abs(pad.axes[3] || 0) > dead) {
        this.pitch = THREE3.MathUtils.clamp(this.pitch - pad.axes[3] * dt * 1.8, -1.35, 1.35);
      }
      if (pad.buttons[0]?.pressed) vertical += 1;
      if (pad.buttons[1]?.pressed) vertical -= 1;
    } catch {
    }
    return { moveX, moveZ, vertical };
  }
  stepSimulation(dt) {
    this.animTime += dt;
    this.entities.lensViewModel.visible = this.screen === "playing" && this.balloonLiftoffTimer < 0;
    if (this.screen === "title") {
      const orbitA = Math.sin(this.animTime * 0.22) * 1.5;
      this.camera.position.set(-12 + Math.sin(this.animTime * 0.18) * 1.4, 4.2, -5);
      this.camera.lookAt(8 + orbitA, 3.2, 10);
      this.env.update(this.animTime, dt, this.camera.position.x, this.camera.position.z, 0);
      this.entities.update(this.animTime, dt, 0, false, 1, 0);
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, "", this.sound.isMuted(), dt, this.animTime);
      return;
    }
    if (this.screen === "gameover" || this.paused) {
      this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, this.rainFactor);
      this.entities.update(this.animTime, dt, this.rainFactor, false, 3, this.screen === "gameover" ? 1 : 0);
      if (this.screen === "gameover") {
        const bPos = this.entities.balloonGroup.position;
        this.camera.position.set(bPos.x - 13, bPos.y + 4, bPos.z + 13);
        this.camera.lookAt(bPos.x, bPos.y + 5.5, bPos.z);
      }
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, "", this.sound.isMuted(), dt, this.animTime);
      return;
    }
    this.elapsedSeconds += dt;
    this.rainCountdown -= dt;
    if (this.rainCountdown <= 0) {
      this.toggleRain(!this.rainActive);
    }
    const targetRain = this.rainActive ? 1 : 0;
    this.rainFactor = THREE3.MathUtils.lerp(this.rainFactor, targetRain, Math.min(1, dt * 1.8));
    if (this.balloonLiftoffTimer >= 0) {
      this.balloonLiftoffTimer += dt;
      const liftT = Math.min(1, this.balloonLiftoffTimer / 4.2);
      this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, this.rainFactor);
      this.entities.update(this.animTime, dt, this.rainFactor, false, 3, liftT);
      const bPos = this.entities.balloonGroup.position;
      this.playerPos.set(bPos.x, bPos.y + 1.5, bPos.z);
      this.camera.position.set(bPos.x - 13, bPos.y + 4, bPos.z + 13);
      this.camera.lookAt(bPos.x, bPos.y + 5.5, bPos.z);
      if (liftT >= 1) {
        this.screen = "gameover";
        this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
        if (this.profile.bestTimeSeconds === null || this.elapsedSeconds < this.profile.bestTimeSeconds) {
          this.profile.bestTimeSeconds = Math.round(this.elapsedSeconds);
        }
        void saveProfile(this.profile);
      }
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, "", this.sound.isMuted(), dt, this.animTime);
      return;
    }
    if (!this.journalOpen && !this.inspectingSpec) {
      this.updatePlayerMovement(dt);
    }
    const wasUnderwater = this.underwater;
    this.underwater = this.playerPos.y < WATER_LEVEL - 0.05;
    if (this.underwater !== wasUnderwater) {
      this.sound.playSfx("splash");
      this.sound.setZone(this.underwater ? "underwater" : this.rainActive ? "rain" : "sunny");
    }
    const targetFov = this.lensActive ? 54 : 70;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE3.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 10));
      this.camera.updateProjectionMatrix();
    }
    const sunnyFog = new THREE3.Color(4169960);
    const rainFog = new THREE3.Color(6260116);
    const uwFog = new THREE3.Color(750471);
    if (this.underwater) {
      this.fog.color.lerp(uwFog, Math.min(1, dt * 8));
      this.fog.density = THREE3.MathUtils.lerp(this.fog.density, 0.042, Math.min(1, dt * 6));
    } else {
      const airFog = sunnyFog.clone().lerp(rainFog, this.rainFactor);
      this.fog.color.lerp(airFog, Math.min(1, dt * 4));
      this.fog.density = THREE3.MathUtils.lerp(this.fog.density, 16e-4 + this.rainFactor * 0.0146, Math.min(1, dt * 4));
    }
    this.sunLight.intensity = 3.15 - this.rainFactor * 1.35;
    this.underwaterEl?.classList.toggle("active", this.underwater);
    this.rainEl?.classList.toggle("active", this.rainActive && !this.underwater);
    this.lensEl?.classList.toggle("active", this.lensActive);
    this.sunLight.position.set(this.playerPos.x + 24, 38, this.playerPos.z + 18);
    this.sunLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.updateCameraTransform();
    this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, this.rainFactor);
    this.entities.update(this.animTime, dt, this.rainFactor, this.lensActive, this.getPhase(), 0);
    this.findNearestInteractable();
    const promptInfo = this.getPromptInfo();
    const compass = this.getCompassText();
    this.ui.sync(
      this.getSnapshot(),
      this.unlockedIds,
      this.inspectingSpec,
      promptInfo,
      compass,
      this.sound.isMuted(),
      dt,
      this.animTime
    );
  }
  updatePlayerMovement(dt) {
    const gp = this.pollGamepad(dt);
    let fwdInput = gp.moveZ;
    let strafeInput = gp.moveX;
    let vertInput = gp.vertical;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) fwdInput += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) fwdInput -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) strafeInput += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) strafeInput -= 1;
    if (this.keys.has("Space")) vertInput += 1;
    if (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || this.keys.has("KeyC")) vertInput -= 1;
    const forward = new THREE3.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE3.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const moveDir = new THREE3.Vector3().addScaledVector(forward, fwdInput).addScaledVector(right, strafeInput);
    if (moveDir.lengthSq() > 1) moveDir.normalize();
    const floorY = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    const inWaterZone = floorY < WATER_LEVEL - 0.15;
    if (inWaterZone && this.playerPos.y < WATER_LEVEL + 0.85) {
      const swimSpeed = 7.4;
      this.playerVel.x = THREE3.MathUtils.lerp(this.playerVel.x, moveDir.x * swimSpeed, Math.min(1, dt * 8));
      this.playerVel.z = THREE3.MathUtils.lerp(this.playerVel.z, moveDir.z * swimSpeed, Math.min(1, dt * 8));
      const lookSwimY = Math.sin(this.pitch) * fwdInput * 4.5;
      const targetVy = vertInput * 4.8 + lookSwimY;
      this.playerVel.y = THREE3.MathUtils.lerp(this.playerVel.y, targetVy, Math.min(1, dt * 6));
      this.playerPos.addScaledVector(this.playerVel, dt);
      this.playerPos.y = THREE3.MathUtils.clamp(this.playerPos.y, floorY + 0.65, WATER_LEVEL + 0.6);
    } else {
      const walkSpeed = 8.4;
      this.playerVel.x = THREE3.MathUtils.lerp(this.playerVel.x, moveDir.x * walkSpeed, Math.min(1, dt * 12));
      this.playerVel.z = THREE3.MathUtils.lerp(this.playerVel.z, moveDir.z * walkSpeed, Math.min(1, dt * 12));
      if (this.onGround && vertInput > 0) {
        this.playerVel.y = 6.2;
        this.onGround = false;
      }
      this.playerVel.y -= 17.5 * dt;
      this.playerPos.addScaledVector(this.playerVel, dt);
      const newFloor = getTerrainHeight(this.playerPos.x, this.playerPos.z);
      if (this.playerPos.y <= newFloor + 1.65) {
        this.playerPos.y = newFloor + 1.65;
        this.playerVel.y = 0;
        this.onGround = true;
      }
    }
    this.playerPos.x = THREE3.MathUtils.clamp(this.playerPos.x, -34, 34);
    this.playerPos.z = THREE3.MathUtils.clamp(this.playerPos.z, -35, 34);
  }
  updateCameraTransform() {
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }
  findNearestInteractable() {
    const range = this.lensActive ? 5.6 : 4.4;
    let bestSpec = null;
    for (const s of this.entities.specimens) {
      if (s.collected) continue;
      const d = Math.hypot(s.x - this.playerPos.x, s.z - this.playerPos.z);
      if (d <= range && (!bestSpec || d < bestSpec.dist)) {
        bestSpec = { spec: s, dist: d };
      }
    }
    const drumDist = Math.hypot(RAIN_DRUM_POS.x - this.playerPos.x, RAIN_DRUM_POS.z - this.playerPos.z);
    const balloonDist = Math.hypot(BALLOON_PAD.x - this.playerPos.x, BALLOON_PAD.z - this.playerPos.z);
    if (balloonDist <= 6.2 && this.isBalloonUnlocked()) {
      this.nearestTarget = { type: "balloon", dist: balloonDist };
    } else if (bestSpec) {
      this.nearestTarget = { type: "specimen", spec: bestSpec.spec, dist: bestSpec.dist };
    } else if (drumDist <= 4.2) {
      this.nearestTarget = { type: "drum", dist: drumDist };
    } else if (balloonDist <= 6.2) {
      this.nearestTarget = { type: "balloon", dist: balloonDist };
    } else {
      this.nearestTarget = null;
    }
  }
  getPromptInfo() {
    if (!this.nearestTarget) return null;
    if (this.nearestTarget.type === "drum") {
      return {
        text: "[E / Click] Strike Rain Drum to summon tropical rain",
        lockedRain: false,
        targetReady: true
      };
    }
    if (this.nearestTarget.type === "balloon") {
      return this.isBalloonUnlocked() ? { text: "[E / Click] Board Giant Mushroom Balloon & Escape!", lockedRain: false, targetReady: true } : {
        text: `Giant Mushroom Balloon (Collect ${this.getMycoralCount()}/4 Mycoral & ${this.getSporeCount()}/${SPORES_REQUIRED_TO_ESCAPE} Spores)`,
        lockedRain: false,
        targetReady: false
      };
    }
    const spec = this.nearestTarget.spec;
    if (spec.def.requiresRain && !this.rainActive) {
      return {
        text: "Dormant Spore \u2014 Sprouts during Tropical Rain (or strike Beach Rain Drum)",
        lockedRain: true,
        targetReady: false
      };
    }
    return {
      text: spec.def.kind === "mycoral" ? "[E / Click] Magnify & Identify Mycoral Specimen" : "[E / Click] Magnify & Identify Fungal Spore",
      lockedRain: false,
      targetReady: true
    };
  }
  getCompassText() {
    const phase = this.getPhase();
    if (phase === 3) {
      const dist = Math.round(Math.hypot(BALLOON_PAD.x - this.playerPos.x, BALLOON_PAD.z - this.playerPos.z));
      return `Escape Target: Cliffside Mushroom Balloon (${dist}m)`;
    }
    const wantedKind = phase === 1 ? "mycoral" : "spore";
    let best = null;
    let bestDist = Infinity;
    for (const s of this.entities.specimens) {
      if (s.collected || s.def.kind !== wantedKind) continue;
      if (s.def.requiresRain && !this.rainActive) continue;
      const d = Math.hypot(s.x - this.playerPos.x, s.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (!best) {
      return "Rain-sprouting spores ahead! Wait for rain or strike the Beach Rain Drum.";
    }
    const dx = best.x - this.playerPos.x;
    const dz = best.z - this.playerPos.z;
    const dir = `${dz > 2 ? "Lagoon " : dz < -2 ? "Jungle " : ""}${dx > 3 ? "East" : dx < -3 ? "West" : ""}`.trim() || "Ahead";
    return `Nearest ${wantedKind === "mycoral" ? "Mycoral" : "Spore"}: ${Math.round(bestDist)}m (${dir})`;
  }
  getSnapshot() {
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      phase: this.getPhase(),
      mycoralFound: this.getMycoralCount(),
      mycoralTotal: 4,
      sporesFound: this.getSporeCount(),
      sporesRequired: SPORES_REQUIRED_TO_ESCAPE,
      sporesTotal: 10,
      balloonUnlocked: this.isBalloonUnlocked(),
      rainActive: this.rainActive,
      rainCountdown: Math.max(0, this.rainCountdown),
      lensActive: this.lensActive,
      journalOpen: this.journalOpen,
      inspectingId: this.inspectingSpec ? this.inspectingSpec.uid : null,
      underwater: this.underwater,
      pointerLocked: this.pointerLocked,
      elapsedSeconds: Math.round(this.elapsedSeconds * 10) / 10,
      crabSteals: this.crabSteals,
      player: {
        x: Math.round(this.playerPos.x * 100) / 100,
        y: Math.round(this.playerPos.y * 100) / 100,
        z: Math.round(this.playerPos.z * 100) / 100,
        yaw: Math.round(this.yaw * 100) / 100,
        pitch: Math.round(this.pitch * 100) / 100
      }
    };
  }
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(now);
    const dt = Math.min(0.05, Math.max(1e-3, this.timer.getDelta()));
    this.stepSimulation(dt);
    this.composer.render();
  }
  registerWindowHandle() {
    const self = this;
    const handle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(Math.min(0.05, stepDt));
        }
        self.composer.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame() {
        self.startGame();
      },
      toggleLens() {
        self.toggleLens();
      },
      toggleJournal() {
        self.toggleJournal();
      },
      toggleRain() {
        self.toggleRain();
      },
      moveToNearestObjective() {
        const phase = self.getPhase();
        if (phase === 3) {
          self.playerPos.set(BALLOON_PAD.x - 2, BALLOON_PAD.y + 1.65, BALLOON_PAD.z + 2);
          self.yaw = -0.6;
          self.findNearestInteractable();
          return "balloon";
        }
        const wanted = phase === 1 ? "mycoral" : "spore";
        const target = self.entities.specimens.find(
          (s) => !s.collected && s.def.kind === wanted && (!s.def.requiresRain || self.rainActive)
        );
        if (!target) return null;
        const y = getTerrainHeight(target.x, target.z);
        self.playerPos.set(target.x, target.def.kind === "mycoral" ? Math.min(-0.4, y + 1) : y + 1.65, target.z - 2);
        self.yaw = Math.PI;
        self.findNearestInteractable();
        return target.uid;
      },
      inspectNearest() {
        self.findNearestInteractable();
        self.handleInteract();
        return self.inspectingSpec !== null;
      },
      answerInspection(answer) {
        return self.answerInspection(answer);
      }
    };
    window.game = handle;
  }
};

// src/main.ts
async function bootstrap() {
  try {
    await document.fonts.ready;
  } catch {
  }
  const canvas = document.getElementById("game-canvas");
  const uiRoot = document.getElementById("ui-root");
  if (!canvas || !uiRoot) {
    throw new Error("Missing #game-canvas or #ui-root");
  }
  const game = new MycoralGame(canvas, uiRoot);
  await game.init();
}
void bootstrap();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL0dhbWUudHMiLCAiLi4vc3JjL2F1ZGlvL1NvdW5kTWFuYWdlci50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvbXljb2xvZ3kudHMiLCAiLi4vc3JjL3VpL01pY3Jvc2NvcGVDYW52YXMudHMiLCAiLi4vc3JjL3VpL092ZXJsYXlVSS50cyIsICIuLi9zcmMvd29ybGQvVGVycmFpbi50cyIsICIuLi9zcmMvd29ybGQvV29ybGRFbnRpdGllcy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyohXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvKiogR2xvYmFsIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuIEFsbCBjb250YWluZWQgbWV0aG9kcyBhbmQgcHJvcGVydGllcyBhcHBseVxuICAgKiB0byBhbGwgc291bmRzIHRoYXQgYXJlIGN1cnJlbnRseSBwbGF5aW5nIG9yIHdpbGwgYmUgaW4gdGhlIGZ1dHVyZS5cbiAgICovXG4gIHZhciBIb3dsZXJHbG9iYWwgPSBmdW5jdGlvbigpIHtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIHRoZSBnbG9iYWwgSG93bGVyIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBDcmVhdGUgYSBnbG9iYWwgSUQgY291bnRlci5cbiAgICAgIHNlbGYuX2NvdW50ZXIgPSAxMDAwO1xuXG4gICAgICAvLyBQb29sIG9mIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdHMuXG4gICAgICBzZWxmLl9odG1sNUF1ZGlvUG9vbCA9IFtdO1xuICAgICAgc2VsZi5odG1sNVBvb2xTaXplID0gMTA7XG5cbiAgICAgIC8vIEludGVybmFsIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7fTtcbiAgICAgIHNlbGYuX2hvd2xzID0gW107XG4gICAgICBzZWxmLl9tdXRlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5fdm9sdW1lID0gMTtcbiAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5dGhyb3VnaCc7XG4gICAgICBzZWxmLl9uYXZpZ2F0b3IgPSAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgd2luZG93Lm5hdmlnYXRvcikgPyB3aW5kb3cubmF2aWdhdG9yIDogbnVsbDtcblxuICAgICAgLy8gUHVibGljIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLm1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgc2VsZi5ub0F1ZGlvID0gZmFsc2U7XG4gICAgICBzZWxmLnVzaW5nV2ViQXVkaW8gPSB0cnVlO1xuICAgICAgc2VsZi5hdXRvU3VzcGVuZCA9IHRydWU7XG4gICAgICBzZWxmLmN0eCA9IG51bGw7XG5cbiAgICAgIC8vIFNldCB0byBmYWxzZSB0byBkaXNhYmxlIHRoZSBhdXRvIGF1ZGlvIHVubG9ja2VyLlxuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gdHJ1ZTtcblxuICAgICAgLy8gU2V0dXAgdGhlIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICBzZWxmLl9zZXR1cCgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgZ2xvYmFsIHZvbHVtZSBmb3IgYWxsIHNvdW5kcy5cbiAgICAgKiBAcGFyYW0gIHtGbG9hdH0gdm9sIFZvbHVtZSBmcm9tIDAuMCB0byAxLjAuXG4gICAgICogQHJldHVybiB7SG93bGVyL0Zsb2F0fSAgICAgUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24odm9sKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdm9sID0gcGFyc2VGbG9hdCh2b2wpO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAvLyBEb24ndCB1cGRhdGUgYW55IG9mIHRoZSBub2RlcyBpZiB3ZSBhcmUgbXV0ZWQuXG4gICAgICAgIGlmIChzZWxmLl9tdXRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB1c2luZyBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBhZGp1c3QgdGhlIG1hc3RlciBnYWluLlxuICAgICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbmQgY2hhbmdlIHZvbHVtZSBmb3IgYWxsIEhUTUw1IGF1ZGlvIG5vZGVzLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGNoYW5nZSB0aGUgdm9sdW1lcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiB2b2w7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIG11dGluZyBhbmQgdW5tdXRpbmcgZ2xvYmFsbHkuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gbXV0ZWQgSXMgbXV0ZWQgb3Igbm90LlxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgLy8gV2l0aCBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBtdXRlIHRoZSBtYXN0ZXIgZ2Fpbi5cbiAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc2VsZi5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBtdXRlIGFsbCBIVE1MNSBBdWRpbyBub2Rlcy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIG1hcmsgdGhlIGF1ZGlvIG5vZGUgYXMgbXV0ZWQuXG4gICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSAobXV0ZWQpID8gdHJ1ZSA6IHNvdW5kLl9tdXRlZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBzdG9wcGluZyBhbGwgc291bmRzIGdsb2JhbGx5LlxuICAgICAqL1xuICAgIHN0b3A6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgc3RvcCB0aGVtLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHNlbGYuX2hvd2xzW2ldLnN0b3AoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSBhbGwgY3VycmVudGx5IGxvYWRlZCBIb3dsIG9iamVjdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICBmb3IgKHZhciBpPXNlbGYuX2hvd2xzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0udW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgdG8gbWFrZSBzdXJlIGl0IGlzIGZ1bGx5IHJlc2V0LlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbyAmJiBzZWxmLmN0eCAmJiB0eXBlb2Ygc2VsZi5jdHguY2xvc2UgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LmNsb3NlKCk7XG4gICAgICAgIHNlbGYuY3R4ID0gbnVsbDtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBjb2RlYyBzdXBwb3J0IG9mIHNwZWNpZmljIGV4dGVuc2lvbi5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV4dCBBdWRpbyBmaWxlIGV4dGVudGlvbi5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufVxuICAgICAqL1xuICAgIGNvZGVjczogZnVuY3Rpb24oZXh0KSB7XG4gICAgICByZXR1cm4gKHRoaXMgfHwgSG93bGVyKS5fY29kZWNzW2V4dC5yZXBsYWNlKC9eeC0vLCAnJyldO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTZXR1cCB2YXJpb3VzIHN0YXRlIHZhbHVlcyBmb3IgZ2xvYmFsIHRyYWNraW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfc2V0dXA6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gS2VlcHMgdHJhY2sgb2YgdGhlIHN1c3BlbmQvcmVzdW1lIHN0YXRlIG9mIHRoZSBBdWRpb0NvbnRleHQuXG4gICAgICBzZWxmLnN0YXRlID0gc2VsZi5jdHggPyBzZWxmLmN0eC5zdGF0ZSB8fCAnc3VzcGVuZGVkJyA6ICdzdXNwZW5kZWQnO1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IGJlZ2luIHRoZSAzMC1zZWNvbmQgc3VzcGVuZCBwcm9jZXNzXG4gICAgICBzZWxmLl9hdXRvU3VzcGVuZCgpO1xuXG4gICAgICAvLyBDaGVjayBpZiBhdWRpbyBpcyBhdmFpbGFibGUuXG4gICAgICBpZiAoIXNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICAvLyBObyBhdWRpbyBpcyBhdmFpbGFibGUgb24gdGhpcyBzeXN0ZW0gaWYgbm9BdWRpbyBpcyBzZXQgdG8gdHJ1ZS5cbiAgICAgICAgaWYgKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlIGNhbnBsYXl0aHJvdWdoIGV2ZW50IGlzIGF2YWlsYWJsZS5cbiAgICAgICAgICAgIGlmICh0eXBlb2YgdGVzdC5vbmNhbnBsYXl0aHJvdWdoID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzZWxmLl9jYW5QbGF5RXZlbnQgPSAnY2FucGxheSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFRlc3QgdG8gbWFrZSBzdXJlIGF1ZGlvIGlzbid0IGRpc2FibGVkIGluIEludGVybmV0IEV4cGxvcmVyLlxuICAgICAgdHJ5IHtcbiAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcbiAgICAgICAgaWYgKHRlc3QubXV0ZWQpIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIChlKSB7fVxuXG4gICAgICAvLyBDaGVjayBmb3Igc3VwcG9ydGVkIGNvZGVjcy5cbiAgICAgIGlmICghc2VsZi5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX3NldHVwQ29kZWNzKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBmb3IgYnJvd3NlciBzdXBwb3J0IGZvciB2YXJpb3VzIGNvZGVjcyBhbmQgY2FjaGUgdGhlIHJlc3VsdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cENvZGVjczogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdmFyIGF1ZGlvVGVzdCA9IG51bGw7XG5cbiAgICAgIC8vIE11c3Qgd3JhcCBpbiBhIHRyeS9jYXRjaCBiZWNhdXNlIElFMTEgaW4gc2VydmVyIG1vZGUgdGhyb3dzIGFuIGVycm9yLlxuICAgICAgdHJ5IHtcbiAgICAgICAgYXVkaW9UZXN0ID0gKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpID8gbmV3IEF1ZGlvKCkgOiBudWxsO1xuICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoIWF1ZGlvVGVzdCB8fCB0eXBlb2YgYXVkaW9UZXN0LmNhblBsYXlUeXBlICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICB2YXIgbXBlZ1Rlc3QgPSBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wZWc7JykucmVwbGFjZSgvXm5vJC8sICcnKTtcblxuICAgICAgLy8gT3BlcmEgdmVyc2lvbiA8MzMgaGFzIG1peGVkIE1QMyBzdXBwb3J0LCBzbyB3ZSBuZWVkIHRvIGNoZWNrIGZvciBhbmQgYmxvY2sgaXQuXG4gICAgICB2YXIgdWEgPSBzZWxmLl9uYXZpZ2F0b3IgPyBzZWxmLl9uYXZpZ2F0b3IudXNlckFnZW50IDogJyc7XG4gICAgICB2YXIgY2hlY2tPcGVyYSA9IHVhLm1hdGNoKC9PUFJcXC8oXFxkKykvZyk7XG4gICAgICB2YXIgaXNPbGRPcGVyYSA9IChjaGVja09wZXJhICYmIHBhcnNlSW50KGNoZWNrT3BlcmFbMF0uc3BsaXQoJy8nKVsxXSwgMTApIDwgMzMpO1xuICAgICAgdmFyIGNoZWNrU2FmYXJpID0gdWEuaW5kZXhPZignU2FmYXJpJykgIT09IC0xICYmIHVhLmluZGV4T2YoJ0Nocm9tZScpID09PSAtMTtcbiAgICAgIHZhciBzYWZhcmlWZXJzaW9uID0gdWEubWF0Y2goL1ZlcnNpb25cXC8oLio/KSAvKTtcbiAgICAgIHZhciBpc09sZFNhZmFyaSA9IChjaGVja1NhZmFyaSAmJiBzYWZhcmlWZXJzaW9uICYmIHBhcnNlSW50KHNhZmFyaVZlcnNpb25bMV0sIDEwKSA8IDE1KTtcblxuICAgICAgc2VsZi5fY29kZWNzID0ge1xuICAgICAgICBtcDM6ICEhKCFpc09sZE9wZXJhICYmIChtcGVnVGVzdCB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wMzsnKS5yZXBsYWNlKC9ebm8kLywgJycpKSksXG4gICAgICAgIG1wZWc6ICEhbXBlZ1Rlc3QsXG4gICAgICAgIG9wdXM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cIm9wdXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nZzogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBvZ2E6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2F2OiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdjsgY29kZWNzPVwiMVwiJykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93YXYnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgYWFjOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGNhZjogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtY2FmOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG00YTogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW00YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL200YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRiOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtcDQ6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIHdlYmE6ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIHdlYm06ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIGRvbGJ5OiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXA0OyBjb2RlY3M9XCJlYy0zXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBmbGFjOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtZmxhYzsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2ZsYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJylcbiAgICAgIH07XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTb21lIGJyb3dzZXJzL2RldmljZXMgd2lsbCBvbmx5IGFsbG93IGF1ZGlvIHRvIGJlIHBsYXllZCBhZnRlciBhIHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICogQXR0ZW1wdCB0byBhdXRvbWF0aWNhbGx5IHVubG9jayBhdWRpbyBvbiB0aGUgZmlyc3QgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBDb25jZXB0IGZyb206IGh0dHA6Ly9wYXVsYmFrYXVzLmNvbS90dXRvcmlhbHMvaHRtbDUvd2ViLWF1ZGlvLW9uLWlvcy9cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3VubG9ja0F1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIE9ubHkgcnVuIHRoaXMgaWYgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZCBhbmQgaXQgaGFzbid0IGFscmVhZHkgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChzZWxmLl9hdWRpb1VubG9ja2VkIHx8ICFzZWxmLmN0eCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgICAgIHNlbGYuYXV0b1VubG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTb21lIG1vYmlsZSBkZXZpY2VzL3BsYXRmb3JtcyBoYXZlIGRpc3RvcnRpb24gaXNzdWVzIHdoZW4gb3BlbmluZy9jbG9zaW5nIHRhYnMgYW5kL29yIHdlYiB2aWV3cy5cbiAgICAgIC8vIEJ1Z3MgaW4gdGhlIGJyb3dzZXIgKGVzcGVjaWFsbHkgTW9iaWxlIFNhZmFyaSkgY2FuIGNhdXNlIHRoZSBzYW1wbGVSYXRlIHRvIGNoYW5nZSBmcm9tIDQ0MTAwIHRvIDQ4MDAwLlxuICAgICAgLy8gQnkgY2FsbGluZyBIb3dsZXIudW5sb2FkKCksIHdlIGNyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgd2l0aCB0aGUgY29ycmVjdCBzYW1wbGVSYXRlLlxuICAgICAgaWYgKCFzZWxmLl9tb2JpbGVVbmxvYWRlZCAmJiBzZWxmLmN0eC5zYW1wbGVSYXRlICE9PSA0NDEwMCkge1xuICAgICAgICBzZWxmLl9tb2JpbGVVbmxvYWRlZCA9IHRydWU7XG4gICAgICAgIHNlbGYudW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNjcmF0Y2ggYnVmZmVyIGZvciBlbmFibGluZyBpT1MgdG8gZGlzcG9zZSBvZiB3ZWIgYXVkaW8gYnVmZmVycyBjb3JyZWN0bHksIGFzIHBlcjpcbiAgICAgIC8vIGh0dHA6Ly9zdGFja292ZXJmbG93LmNvbS9xdWVzdGlvbnMvMjQxMTk2ODRcbiAgICAgIHNlbGYuX3NjcmF0Y2hCdWZmZXIgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXIoMSwgMSwgMjIwNTApO1xuXG4gICAgICAvLyBDYWxsIHRoaXMgbWV0aG9kIG9uIHRvdWNoIHN0YXJ0IHRvIGNyZWF0ZSBhbmQgcGxheSBhIGJ1ZmZlcixcbiAgICAgIC8vIHRoZW4gY2hlY2sgaWYgdGhlIGF1ZGlvIGFjdHVhbGx5IHBsYXllZCB0byBkZXRlcm1pbmUgaWZcbiAgICAgIC8vIGF1ZGlvIGhhcyBub3cgYmVlbiB1bmxvY2tlZCBvbiBpT1MsIEFuZHJvaWQsIGV0Yy5cbiAgICAgIHZhciB1bmxvY2sgPSBmdW5jdGlvbihlKSB7XG4gICAgICAgIC8vIENyZWF0ZSBhIHBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cyB0aGF0IGNhblxuICAgICAgICAvLyBiZSB1c2VkIGZvciBwbGF5aW5nIHNvdW5kcyB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uIEhUTUw1XG4gICAgICAgIC8vIEF1ZGlvIG9iamVjdHMgbXVzdCBiZSBpbmRpdmlkdWFsbHkgdW5sb2NrZWQsIGFzIG9wcG9zZWRcbiAgICAgICAgLy8gdG8gdGhlIFdlYkF1ZGlvIEFQSSB3aGljaCBvbmx5IG5lZWRzIGEgc2luZ2xlIGFjdGl2YXRpb24uXG4gICAgICAgIC8vIFRoaXMgbXVzdCBvY2N1ciBiZWZvcmUgV2ViQXVkaW8gc2V0dXAgb3IgdGhlIHNvdXJjZS5vbmVuZGVkXG4gICAgICAgIC8vIGV2ZW50IHdpbGwgbm90IGZpcmUuXG4gICAgICAgIHdoaWxlIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGggPCBzZWxmLmh0bWw1UG9vbFNpemUpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIGF1ZGlvTm9kZSA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBNYXJrIHRoaXMgQXVkaW8gb2JqZWN0IGFzIHVubG9ja2VkIHRvIGVuc3VyZSBpdCBjYW4gZ2V0IHJldHVybmVkXG4gICAgICAgICAgICAvLyB0byB0aGUgdW5sb2NrZWQgcG9vbCB3aGVuIHJlbGVhc2VkLlxuICAgICAgICAgICAgYXVkaW9Ob2RlLl91bmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgICAgIC8vIEFkZCB0aGUgYXVkaW8gbm9kZSB0byB0aGUgcG9vbC5cbiAgICAgICAgICAgIHNlbGYuX3JlbGVhc2VIdG1sNUF1ZGlvKGF1ZGlvTm9kZSk7XG4gICAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbnkgYXNzaWduZWQgYXVkaW8gbm9kZXMgYW5kIHVubG9jayB0aGVtLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIHVubG9jayB0aGUgYXVkaW8gbm9kZXMuXG4gICAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLl91bmxvY2tlZCkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLl91bmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUubG9hZCgpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRml4IEFuZHJvaWQgY2FuIG5vdCBwbGF5IGluIHN1c3BlbmQgc3RhdGUuXG4gICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcblxuICAgICAgICAvLyBDcmVhdGUgYW4gZW1wdHkgYnVmZmVyLlxuICAgICAgICB2YXIgc291cmNlID0gc2VsZi5jdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBzZWxmLl9zY3JhdGNoQnVmZmVyO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChzZWxmLmN0eC5kZXN0aW5hdGlvbik7XG5cbiAgICAgICAgLy8gUGxheSB0aGUgZW1wdHkgYnVmZmVyLlxuICAgICAgICBpZiAodHlwZW9mIHNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzb3VyY2Uubm90ZU9uKDApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNvdXJjZS5zdGFydCgwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENhbGxpbmcgcmVzdW1lKCkgb24gYSBzdGFjayBpbml0aWF0ZWQgYnkgdXNlciBnZXN0dXJlIGlzIHdoYXQgYWN0dWFsbHkgdW5sb2NrcyB0aGUgYXVkaW8gb24gQW5kcm9pZCBDaHJvbWUgPj0gNTUuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgc2VsZi5jdHgucmVzdW1lKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXR1cCBhIHRpbWVvdXQgdG8gY2hlY2sgdGhhdCB3ZSBhcmUgdW5sb2NrZWQgb24gdGhlIG5leHQgZXZlbnQgbG9vcC5cbiAgICAgICAgc291cmNlLm9uZW5kZWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzb3VyY2UuZGlzY29ubmVjdCgwKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgdW5sb2NrZWQgc3RhdGUgYW5kIHByZXZlbnQgdGhpcyBjaGVjayBmcm9tIGhhcHBlbmluZyBhZ2Fpbi5cbiAgICAgICAgICBzZWxmLl9hdWRpb1VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFJlbW92ZSB0aGUgdG91Y2ggc3RhcnQgbGlzdGVuZXIuXG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hlbmQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgICAgIC8vIExldCBhbGwgc291bmRzIGtub3cgdGhhdCBhdWRpbyBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHNlbGYuX2hvd2xzW2ldLl9lbWl0KCd1bmxvY2snKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhIHRvdWNoIHN0YXJ0IGxpc3RlbmVyIHRvIGF0dGVtcHQgYW4gdW5sb2NrIGluLlxuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC4gSWYgbm9uZSBhcmUgbGVmdCxcbiAgICAgKiByZXR1cm4gYSBuZXcgQXVkaW8gb2JqZWN0IGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICogQHJldHVybiB7QXVkaW99IEhUTUw1IEF1ZGlvIG9iamVjdC5cbiAgICAgKi9cbiAgICBfb2J0YWluSHRtbDVBdWRpbzogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBSZXR1cm4gdGhlIG5leHQgb2JqZWN0IGZyb20gdGhlIHBvb2wgaWYgb25lIGV4aXN0cy5cbiAgICAgIGlmIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnBvcCgpO1xuICAgICAgfVxuXG4gICAgICAvLy5DaGVjayBpZiB0aGUgYXVkaW8gaXMgbG9ja2VkIGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICB2YXIgdGVzdFBsYXkgPSBuZXcgQXVkaW8oKS5wbGF5KCk7XG4gICAgICBpZiAodGVzdFBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmICh0ZXN0UGxheSBpbnN0YW5jZW9mIFByb21pc2UgfHwgdHlwZW9mIHRlc3RQbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgIHRlc3RQbGF5LmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignSFRNTDUgQXVkaW8gcG9vbCBleGhhdXN0ZWQsIHJldHVybmluZyBwb3RlbnRpYWxseSBsb2NrZWQgYXVkaW8gb2JqZWN0LicpO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG5ldyBBdWRpbygpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gYW4gYWN0aXZhdGVkIEhUTUw1IEF1ZGlvIG9iamVjdCB0byB0aGUgcG9vbC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3JlbGVhc2VIdG1sNUF1ZGlvOiBmdW5jdGlvbihhdWRpbykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gRG9uJ3QgYWRkIGF1ZGlvIHRvIHRoZSBwb29sIGlmIHdlIGRvbid0IGtub3cgaWYgaXQgaGFzIGJlZW4gdW5sb2NrZWQuXG4gICAgICBpZiAoYXVkaW8uX3VubG9ja2VkKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnB1c2goYXVkaW8pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSBzdXNwZW5kIHRoZSBXZWIgQXVkaW8gQXVkaW9Db250ZXh0IGFmdGVyIG5vIHNvdW5kIGhhcyBwbGF5ZWQgZm9yIDMwIHNlY29uZHMuXG4gICAgICogVGhpcyBzYXZlcyBwcm9jZXNzaW5nL2VuZXJneSBhbmQgZml4ZXMgdmFyaW91cyBicm93c2VyLXNwZWNpZmljIGJ1Z3Mgd2l0aCBhdWRpbyBnZXR0aW5nIHN0dWNrLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfYXV0b1N1c3BlbmQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuYXV0b1N1c3BlbmQgfHwgIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5zdXNwZW5kID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBpZiBhbnkgc291bmRzIGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8c2VsZi5faG93bHNbaV0uX3NvdW5kcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fc291bmRzW2pdLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIHNvdW5kIGhhcyBwbGF5ZWQgYWZ0ZXIgMzAgc2Vjb25kcywgc3VzcGVuZCB0aGUgY29udGV4dC5cbiAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGluZyc7XG5cbiAgICAgICAgLy8gSGFuZGxlIHVwZGF0aW5nIHRoZSBzdGF0ZSBvZiB0aGUgYXVkaW8gY29udGV4dCBhZnRlciBzdXNwZW5kaW5nLlxuICAgICAgICB2YXIgaGFuZGxlU3VzcGVuc2lvbiA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGVkJztcblxuICAgICAgICAgIGlmIChzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQpIHtcbiAgICAgICAgICAgIGRlbGV0ZSBzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQ7XG4gICAgICAgICAgICBzZWxmLl9hdXRvUmVzdW1lKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIEVpdGhlciB0aGUgc3RhdGUgZ2V0cyBzdXNwZW5kZWQgb3IgaXQgaXMgaW50ZXJydXB0ZWQuXG4gICAgICAgIC8vIEVpdGhlciB3YXksIHdlIG5lZWQgdG8gdXBkYXRlIHRoZSBzdGF0ZSB0byBzdXNwZW5kZWQuXG4gICAgICAgIHNlbGYuY3R4LnN1c3BlbmQoKS50aGVuKGhhbmRsZVN1c3BlbnNpb24sIGhhbmRsZVN1c3BlbnNpb24pO1xuICAgICAgfSwgMzAwMDApO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSByZXN1bWUgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgd2hlbiBhIG5ldyBzb3VuZCBpcyBwbGF5ZWQuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvUmVzdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKCFzZWxmLmN0eCB8fCB0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnICYmIHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlID09PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LnJlc3VtZSgpLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdydW5uaW5nJztcblxuICAgICAgICAgIC8vIEVtaXQgdG8gYWxsIEhvd2xzIHRoYXQgdGhlIGF1ZGlvIGhhcyByZXN1bWVkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3Jlc3VtZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRpbmcnKSB7XG4gICAgICAgIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cbiAgfTtcblxuICAvLyBTZXR1cCB0aGUgZ2xvYmFsIGF1ZGlvIGNvbnRyb2xsZXIuXG4gIHZhciBIb3dsZXIgPSBuZXcgSG93bGVyR2xvYmFsKCk7XG5cbiAgLyoqIEdyb3VwIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhbiBhdWRpbyBncm91cCBjb250cm9sbGVyLlxuICAgKiBAcGFyYW0ge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICovXG4gIHZhciBIb3dsID0gZnVuY3Rpb24obykge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFRocm93IGFuIGVycm9yIGlmIG5vIHNvdXJjZSBpcyBwcm92aWRlZC5cbiAgICBpZiAoIW8uc3JjIHx8IG8uc3JjLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc29sZS5lcnJvcignQW4gYXJyYXkgb2Ygc291cmNlIGZpbGVzIG11c3QgYmUgcGFzc2VkIHdpdGggYW55IG5ldyBIb3dsLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHNlbGYuaW5pdChvKTtcbiAgfTtcbiAgSG93bC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSBhIG5ldyBIb3dsIGdyb3VwIG9iamVjdC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG8gUGFzc2VkIGluIHByb3BlcnRpZXMgZm9yIHRoaXMgZ3JvdXAuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbihvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9hdXRvcGxheSA9IG8uYXV0b3BsYXkgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9mb3JtYXQgPSAodHlwZW9mIG8uZm9ybWF0ICE9PSAnc3RyaW5nJykgPyBvLmZvcm1hdCA6IFtvLmZvcm1hdF07XG4gICAgICBzZWxmLl9odG1sNSA9IG8uaHRtbDUgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9tdXRlZCA9IG8ubXV0ZSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2xvb3AgPSBvLmxvb3AgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9wb29sID0gby5wb29sIHx8IDU7XG4gICAgICBzZWxmLl9wcmVsb2FkID0gKHR5cGVvZiBvLnByZWxvYWQgPT09ICdib29sZWFuJyB8fCBvLnByZWxvYWQgPT09ICdtZXRhZGF0YScpID8gby5wcmVsb2FkIDogdHJ1ZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBvLnJhdGUgfHwgMTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IG8uc3ByaXRlIHx8IHt9O1xuICAgICAgc2VsZi5fc3JjID0gKHR5cGVvZiBvLnNyYyAhPT0gJ3N0cmluZycpID8gby5zcmMgOiBbby5zcmNdO1xuICAgICAgc2VsZi5fdm9sdW1lID0gby52b2x1bWUgIT09IHVuZGVmaW5lZCA/IG8udm9sdW1lIDogMTtcbiAgICAgIHNlbGYuX3hociA9IHtcbiAgICAgICAgbWV0aG9kOiBvLnhociAmJiBvLnhoci5tZXRob2QgPyBvLnhoci5tZXRob2QgOiAnR0VUJyxcbiAgICAgICAgaGVhZGVyczogby54aHIgJiYgby54aHIuaGVhZGVycyA/IG8ueGhyLmhlYWRlcnMgOiBudWxsLFxuICAgICAgICB3aXRoQ3JlZGVudGlhbHM6IG8ueGhyICYmIG8ueGhyLndpdGhDcmVkZW50aWFscyA/IG8ueGhyLndpdGhDcmVkZW50aWFscyA6IGZhbHNlLFxuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgYWxsIG90aGVyIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gMDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ3VubG9hZGVkJztcbiAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgc2VsZi5fZW5kVGltZXJzID0ge307XG4gICAgICBzZWxmLl9xdWV1ZSA9IFtdO1xuICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcblxuICAgICAgLy8gU2V0dXAgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgc2VsZi5fb25lbmQgPSBvLm9uZW5kID8gW3tmbjogby5vbmVuZH1dIDogW107XG4gICAgICBzZWxmLl9vbmZhZGUgPSBvLm9uZmFkZSA/IFt7Zm46IG8ub25mYWRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubG9hZCA9IG8ub25sb2FkID8gW3tmbjogby5vbmxvYWR9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkZXJyb3IgPSBvLm9ubG9hZGVycm9yID8gW3tmbjogby5vbmxvYWRlcnJvcn1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXllcnJvciA9IG8ub25wbGF5ZXJyb3IgPyBbe2ZuOiBvLm9ucGxheWVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGF1c2UgPSBvLm9ucGF1c2UgPyBbe2ZuOiBvLm9ucGF1c2V9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wbGF5ID0gby5vbnBsYXkgPyBbe2ZuOiBvLm9ucGxheX1dIDogW107XG4gICAgICBzZWxmLl9vbnN0b3AgPSBvLm9uc3RvcCA/IFt7Zm46IG8ub25zdG9wfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubXV0ZSA9IG8ub25tdXRlID8gW3tmbjogby5vbm11dGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb252b2x1bWUgPSBvLm9udm9sdW1lID8gW3tmbjogby5vbnZvbHVtZX1dIDogW107XG4gICAgICBzZWxmLl9vbnJhdGUgPSBvLm9ucmF0ZSA/IFt7Zm46IG8ub25yYXRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc2VlayA9IG8ub25zZWVrID8gW3tmbjogby5vbnNlZWt9XSA6IFtdO1xuICAgICAgc2VsZi5fb251bmxvY2sgPSBvLm9udW5sb2NrID8gW3tmbjogby5vbnVubG9ja31dIDogW107XG4gICAgICBzZWxmLl9vbnJlc3VtZSA9IFtdO1xuXG4gICAgICAvLyBXZWIgQXVkaW8gb3IgSFRNTDUgQXVkaW8/XG4gICAgICBzZWxmLl93ZWJBdWRpbyA9IEhvd2xlci51c2luZ1dlYkF1ZGlvICYmICFzZWxmLl9odG1sNTtcblxuICAgICAgLy8gQXV0b21hdGljYWxseSB0cnkgdG8gZW5hYmxlIGF1ZGlvLlxuICAgICAgaWYgKHR5cGVvZiBIb3dsZXIuY3R4ICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4ICYmIEhvd2xlci5hdXRvVW5sb2NrKSB7XG4gICAgICAgIEhvd2xlci5fdW5sb2NrQXVkaW8oKTtcbiAgICAgIH1cblxuICAgICAgLy8gS2VlcCB0cmFjayBvZiB0aGlzIEhvd2wgZ3JvdXAgaW4gdGhlIGdsb2JhbCBjb250cm9sbGVyLlxuICAgICAgSG93bGVyLl9ob3dscy5wdXNoKHNlbGYpO1xuXG4gICAgICAvLyBJZiB0aGV5IHNlbGVjdGVkIGF1dG9wbGF5LCBhZGQgYSBwbGF5IGV2ZW50IHRvIHRoZSBsb2FkIHF1ZXVlLlxuICAgICAgaWYgKHNlbGYuX2F1dG9wbGF5KSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExvYWQgdGhlIHNvdXJjZSBmaWxlIHVubGVzcyBvdGhlcndpc2Ugc3BlY2lmaWVkLlxuICAgICAgaWYgKHNlbGYuX3ByZWxvYWQgJiYgc2VsZi5fcHJlbG9hZCAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHNlbGYubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgYXVkaW8gZmlsZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgbG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgdXJsID0gbnVsbDtcblxuICAgICAgLy8gSWYgbm8gYXVkaW8gaXMgYXZhaWxhYmxlLCBxdWl0IGltbWVkaWF0ZWx5LlxuICAgICAgaWYgKEhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBhdWRpbyBzdXBwb3J0LicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSBvdXIgc291cmNlIGlzIGluIGFuIGFycmF5LlxuICAgICAgaWYgKHR5cGVvZiBzZWxmLl9zcmMgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHNlbGYuX3NyYyA9IFtzZWxmLl9zcmNdO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggdGhlIHNvdXJjZXMgYW5kIHBpY2sgdGhlIGZpcnN0IG9uZSB0aGF0IGlzIGNvbXBhdGlibGUuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc3JjLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHZhciBleHQsIHN0cjtcblxuICAgICAgICBpZiAoc2VsZi5fZm9ybWF0ICYmIHNlbGYuX2Zvcm1hdFtpXSkge1xuICAgICAgICAgIC8vIElmIGFuIGV4dGVuc2lvbiB3YXMgc3BlY2lmaWVkLCB1c2UgdGhhdCBpbnN0ZWFkLlxuICAgICAgICAgIGV4dCA9IHNlbGYuX2Zvcm1hdFtpXTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdXJjZSBpcyBhIHN0cmluZy5cbiAgICAgICAgICBzdHIgPSBzZWxmLl9zcmNbaV07XG4gICAgICAgICAgaWYgKHR5cGVvZiBzdHIgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm9uLXN0cmluZyBmb3VuZCBpbiBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzIC0gaWdub3JpbmcuJyk7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBFeHRyYWN0IHRoZSBmaWxlIGV4dGVuc2lvbiBmcm9tIHRoZSBVUkwgb3IgYmFzZTY0IGRhdGEgVVJJLlxuICAgICAgICAgIGV4dCA9IC9eZGF0YTphdWRpb1xcLyhbXjssXSspOy9pLmV4ZWMoc3RyKTtcbiAgICAgICAgICBpZiAoIWV4dCkge1xuICAgICAgICAgICAgZXh0ID0gL1xcLihbXi5dKykkLy5leGVjKHN0ci5zcGxpdCgnPycsIDEpWzBdKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoZXh0KSB7XG4gICAgICAgICAgICBleHQgPSBleHRbMV0udG9Mb3dlckNhc2UoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb2cgYSB3YXJuaW5nIGlmIG5vIGV4dGVuc2lvbiB3YXMgZm91bmQuXG4gICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdObyBmaWxlIGV4dGVuc2lvbiB3YXMgZm91bmQuIENvbnNpZGVyIHVzaW5nIHRoZSBcImZvcm1hdFwiIHByb3BlcnR5IG9yIHNwZWNpZnkgYW4gZXh0ZW5zaW9uLicpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhpcyBleHRlbnNpb24gaXMgYXZhaWxhYmxlLlxuICAgICAgICBpZiAoZXh0ICYmIEhvd2xlci5jb2RlY3MoZXh0KSkge1xuICAgICAgICAgIHVybCA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIXVybCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm8gY29kZWMgc3VwcG9ydCBmb3Igc2VsZWN0ZWQgYXVkaW8gc291cmNlcy4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9zcmMgPSB1cmw7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgLy8gSWYgdGhlIGhvc3RpbmcgcGFnZSBpcyBIVFRQUyBhbmQgdGhlIHNvdXJjZSBpc24ndCxcbiAgICAgIC8vIGRyb3AgZG93biB0byBIVE1MNSBBdWRpbyB0byBhdm9pZCBNaXhlZCBDb250ZW50IGVycm9ycy5cbiAgICAgIGlmICh3aW5kb3cubG9jYXRpb24ucHJvdG9jb2wgPT09ICdodHRwczonICYmIHVybC5zbGljZSgwLCA1KSA9PT0gJ2h0dHA6Jykge1xuICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBzb3VuZCBvYmplY3QgYW5kIGFkZCBpdCB0byB0aGUgcG9vbC5cbiAgICAgIG5ldyBTb3VuZChzZWxmKTtcblxuICAgICAgLy8gTG9hZCBhbmQgZGVjb2RlIHRoZSBhdWRpbyBkYXRhIGZvciBwbGF5YmFjay5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBsb2FkQnVmZmVyKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUGxheSBhIHNvdW5kIG9yIHJlc3VtZSBwcmV2aW91cyBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmcvTnVtYmVyfSBzcHJpdGUgICBTcHJpdGUgbmFtZSBmb3Igc3ByaXRlIHBsYXliYWNrIG9yIHNvdW5kIGlkIHRvIGNvbnRpbnVlIHByZXZpb3VzLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7TnVtYmVyfSAgICAgICAgICBTb3VuZCBJRC5cbiAgICAgKi9cbiAgICBwbGF5OiBmdW5jdGlvbihzcHJpdGUsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaWQgPSBudWxsO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgaWYgYSBzcHJpdGUsIHNvdW5kIGlkIG9yIG5vdGhpbmcgd2FzIHBhc3NlZFxuICAgICAgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIGlkID0gc3ByaXRlO1xuICAgICAgICBzcHJpdGUgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAnc3RyaW5nJyAmJiBzZWxmLl9zdGF0ZSA9PT0gJ2xvYWRlZCcgJiYgIXNlbGYuX3Nwcml0ZVtzcHJpdGVdKSB7XG4gICAgICAgIC8vIElmIHRoZSBwYXNzZWQgc3ByaXRlIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBVc2UgdGhlIGRlZmF1bHQgc291bmQgc3ByaXRlIChwbGF5cyB0aGUgZnVsbCBhdWRpbyBsZW5ndGgpLlxuICAgICAgICBzcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHNpbmdsZSBwYXVzZWQgc291bmQgdGhhdCBpc24ndCBlbmRlZC5cbiAgICAgICAgLy8gSWYgdGhlcmUgaXMsIHBsYXkgdGhhdCBzb3VuZC4gSWYgbm90LCBjb250aW51ZSBhcyB1c3VhbC5cbiAgICAgICAgaWYgKCFzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHZhciBudW0gPSAwO1xuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX3BhdXNlZCAmJiAhc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgICAgICBudW0rKztcbiAgICAgICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbaV0uX2lkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChudW0gPT09IDEpIHtcbiAgICAgICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlkID0gbnVsbDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzZWxlY3RlZCBub2RlLCBvciBnZXQgb25lIGZyb20gdGhlIHBvb2wuXG4gICAgICB2YXIgc291bmQgPSBpZCA/IHNlbGYuX3NvdW5kQnlJZChpZCkgOiBzZWxmLl9pbmFjdGl2ZVNvdW5kKCk7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBkb2Vzbid0IGV4aXN0LCBkbyBub3RoaW5nLlxuICAgICAgaWYgKCFzb3VuZCkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH1cblxuICAgICAgLy8gU2VsZWN0IHRoZSBzcHJpdGUgZGVmaW5pdGlvbi5cbiAgICAgIGlmIChpZCAmJiAhc3ByaXRlKSB7XG4gICAgICAgIHNwcml0ZSA9IHNvdW5kLl9zcHJpdGUgfHwgJ19fZGVmYXVsdCc7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCB3ZSBtdXN0IHdhaXQgdG8gZ2V0IHRoZSBhdWRpbydzIGR1cmF0aW9uLlxuICAgICAgLy8gV2UgYWxzbyBuZWVkIHRvIHdhaXQgdG8gbWFrZSBzdXJlIHdlIGRvbid0IHJ1biBpbnRvIHJhY2UgY29uZGl0aW9ucyB3aXRoXG4gICAgICAvLyB0aGUgb3JkZXIgb2YgZnVuY3Rpb24gY2FsbHMuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICAgIC8vIFNldCB0aGUgc3ByaXRlIHZhbHVlIG9uIHRoaXMgc291bmQuXG4gICAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgICAgLy8gTWFyayB0aGlzIHNvdW5kIGFzIG5vdCBlbmRlZCBpbiBjYXNlIGFub3RoZXIgc291bmQgaXMgcGxheWVkIGJlZm9yZSB0aGlzIG9uZSBsb2Fkcy5cbiAgICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgICAgLy8gQWRkIHRoZSBzb3VuZCB0byB0aGUgcXVldWUgdG8gYmUgcGxheWVkIG9uIGxvYWQuXG4gICAgICAgIHZhciBzb3VuZElkID0gc291bmQuX2lkO1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BsYXknLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBsYXkoc291bmRJZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc291bmRJZDtcbiAgICAgIH1cblxuICAgICAgLy8gRG9uJ3QgcGxheSB0aGUgc291bmQgaWYgYW4gaWQgd2FzIHBhc3NlZCBhbmQgaXQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgaWYgKGlkICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgIC8vIFRyaWdnZXIgdGhlIHBsYXkgZXZlbnQsIGluIG9yZGVyIHRvIGtlZXAgaXRlcmF0aW5nIHRocm91Z2ggcXVldWUuXG4gICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoJ3BsYXknKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgQXVkaW9Db250ZXh0IGlzbid0IHN1c3BlbmRlZCwgYW5kIHJlc3VtZSBpdCBpZiBpdCBpcy5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBIb3dsZXIuX2F1dG9SZXN1bWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGV0ZXJtaW5lIGhvdyBsb25nIHRvIHBsYXkgZm9yIGFuZCB3aGVyZSB0byBzdGFydCBwbGF5aW5nLlxuICAgICAgdmFyIHNlZWsgPSBNYXRoLm1heCgwLCBzb3VuZC5fc2VlayA+IDAgPyBzb3VuZC5fc2VlayA6IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMCk7XG4gICAgICB2YXIgZHVyYXRpb24gPSBNYXRoLm1heCgwLCAoKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMCkgLSBzZWVrKTtcbiAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG4gICAgICB2YXIgc3RhcnQgPSBzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSAvIDEwMDA7XG4gICAgICB2YXIgc3RvcCA9IChzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzFdKSAvIDEwMDA7XG4gICAgICBzb3VuZC5fc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgICAvLyBNYXJrIHRoZSBzb3VuZCBhcyBlbmRlZCBpbnN0YW50bHkgc28gdGhhdCB0aGlzIGFzeW5jIHBsYXliYWNrXG4gICAgICAvLyBkb2Vzbid0IGdldCBncmFiYmVkIGJ5IGFub3RoZXIgY2FsbCB0byBwbGF5IHdoaWxlIHRoaXMgb25lIHdhaXRzIHRvIHN0YXJ0LlxuICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGFyYW1ldGVycyBvZiB0aGUgc291bmQuXG4gICAgICB2YXIgc2V0UGFyYW1zID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIHNvdW5kLl9wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICBzb3VuZC5fc3RhcnQgPSBzdGFydDtcbiAgICAgICAgc291bmQuX3N0b3AgPSBzdG9wO1xuICAgICAgICBzb3VuZC5fbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcbiAgICAgIH07XG5cbiAgICAgIC8vIEVuZCB0aGUgc291bmQgaW5zdGFudGx5IGlmIHNlZWsgaXMgYXQgdGhlIGVuZC5cbiAgICAgIGlmIChzZWVrID49IHN0b3ApIHtcbiAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEJlZ2luIHRoZSBhY3R1YWwgcGxheWJhY2suXG4gICAgICB2YXIgbm9kZSA9IHNvdW5kLl9ub2RlO1xuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIFdlYiBBdWRpbyBwbGF5YmFjay5cbiAgICAgICAgdmFyIHBsYXlXZWJBdWRpbyA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgc2VsZi5fcmVmcmVzaEJ1ZmZlcihzb3VuZCk7XG5cbiAgICAgICAgICAvLyBTZXR1cCB0aGUgcGxheWJhY2sgcGFyYW1zLlxuICAgICAgICAgIHZhciB2b2wgPSAoc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkKSA/IDAgOiBzb3VuZC5fdm9sdW1lO1xuICAgICAgICAgIG5vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgICAgLy8gUGxheSB0aGUgc291bmQgdXNpbmcgdGhlIHN1cHBvcnRlZCBtZXRob2QuXG4gICAgICAgICAgaWYgKHR5cGVvZiBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzb3VuZC5fbG9vcCA/IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIDg2NDAwKSA6IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIGR1cmF0aW9uKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTdGFydCBhIG5ldyB0aW1lciBpZiBub25lIGlzIHByZXNlbnQuXG4gICAgICAgICAgaWYgKHRpbWVvdXQgIT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgIH0sIDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoSG93bGVyLnN0YXRlID09PSAncnVubmluZycgJiYgSG93bGVyLmN0eC5zdGF0ZSAhPT0gJ2ludGVycnVwdGVkJykge1xuICAgICAgICAgIHBsYXlXZWJBdWRpbygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFdhaXQgZm9yIHRoZSBhdWRpbyBjb250ZXh0IHRvIHJlc3VtZSBiZWZvcmUgcGxheWluZy5cbiAgICAgICAgICBzZWxmLm9uY2UoJ3Jlc3VtZScsIHBsYXlXZWJBdWRpbyk7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIEhUTUw1IEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheUh0bWw1ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgbm9kZS5tdXRlZCA9IHNvdW5kLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCB8fCBIb3dsZXIuX211dGVkIHx8IG5vZGUubXV0ZWQ7XG4gICAgICAgICAgbm9kZS52b2x1bWUgPSBzb3VuZC5fdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAvLyBTb21lIGJyb3dzZXJzIHdpbGwgdGhyb3cgYW4gZXJyb3IgaWYgdGhpcyBpcyBjYWxsZWQgd2l0aG91dCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgcGxheSA9IG5vZGUucGxheSgpO1xuXG4gICAgICAgICAgICAvLyBTdXBwb3J0IG9sZGVyIGJyb3dzZXJzIHRoYXQgZG9uJ3Qgc3VwcG9ydCBwcm9taXNlcywgYW5kIHRodXMgZG9uJ3QgaGF2ZSB0aGlzIGlzc3VlLlxuICAgICAgICAgICAgaWYgKHBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmIChwbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgcGxheS50aGVuID09PSAnZnVuY3Rpb24nKSkge1xuICAgICAgICAgICAgICAvLyBJbXBsZW1lbnRzIGEgbG9jayB0byBwcmV2ZW50IERPTUV4Y2VwdGlvbjogVGhlIHBsYXkoKSByZXF1ZXN0IHdhcyBpbnRlcnJ1cHRlZCBieSBhIGNhbGwgdG8gcGF1c2UoKS5cbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgICAgIC8vIFNldCBwYXJhbSB2YWx1ZXMgaW1tZWRpYXRlbHkuXG4gICAgICAgICAgICAgIHNldFBhcmFtcygpO1xuXG4gICAgICAgICAgICAgIC8vIFJlbGVhc2VzIHRoZSBsb2NrIGFuZCBleGVjdXRlcyBxdWV1ZWQgYWN0aW9ucy5cbiAgICAgICAgICAgICAgcGxheVxuICAgICAgICAgICAgICAgIC50aGVuKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIG5vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgIC5jYXRjaChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgICAgICdvbiBtb2JpbGUgZGV2aWNlcyBhbmQgQ2hyb21lIHdoZXJlIHBsYXliYWNrIHdhcyBub3Qgd2l0aGluIGEgdXNlciBpbnRlcmFjdGlvbi4nKTtcblxuICAgICAgICAgICAgICAgICAgLy8gUmVzZXQgdGhlIGVuZGVkIGFuZCBwYXVzZWQgdmFsdWVzLlxuICAgICAgICAgICAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBTZXR0aW5nIHJhdGUgYmVmb3JlIHBsYXlpbmcgd29uJ3Qgd29yayBpbiBJRSwgc28gd2Ugc2V0IGl0IGFnYWluIGhlcmUuXG4gICAgICAgICAgICBub2RlLnBsYXliYWNrUmF0ZSA9IHNvdW5kLl9yYXRlO1xuXG4gICAgICAgICAgICAvLyBJZiB0aGUgbm9kZSBpcyBzdGlsbCBwYXVzZWQsIHRoZW4gd2UgY2FuIGFzc3VtZSB0aGVyZSB3YXMgYSBwbGF5YmFjayBpc3N1ZS5cbiAgICAgICAgICAgIGlmIChub2RlLnBhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHVwIHRoZSBlbmQgdGltZXIgb24gc3ByaXRlcyBvciBsaXN0ZW4gZm9yIHRoZSBlbmRlZCBldmVudC5cbiAgICAgICAgICAgIGlmIChzcHJpdGUgIT09ICdfX2RlZmF1bHQnIHx8IHNvdW5kLl9sb29wKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgIC8vIEZpcmUgZW5kZWQgb24gdGhpcyBhdWRpbyBub2RlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2VuZGVkKHNvdW5kKTtcblxuICAgICAgICAgICAgICAgIC8vIENsZWFyIHRoaXMgbGlzdGVuZXIuXG4gICAgICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSwgZmFsc2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCBlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICAvLyBJZiB0aGlzIGlzIHN0cmVhbWluZyBhdWRpbywgbWFrZSBzdXJlIHRoZSBzcmMgaXMgc2V0IGFuZCBsb2FkIGFnYWluLlxuICAgICAgICBpZiAobm9kZS5zcmMgPT09ICdkYXRhOmF1ZGlvL3dhdjtiYXNlNjQsVWtsR1JpZ0FBQUJYUVZaRlptMTBJQklBQUFBQkFBRUFSS3dBQUloWUFRQUNBQkFBQUFCa1lYUmhBZ0FBQUFFQScpIHtcbiAgICAgICAgICBub2RlLnNyYyA9IHNlbGYuX3NyYztcbiAgICAgICAgICBub2RlLmxvYWQoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFBsYXkgaW1tZWRpYXRlbHkgaWYgcmVhZHksIG9yIHdhaXQgZm9yIHRoZSAnY2FucGxheXRocm91Z2gnZSB2ZW50LlxuICAgICAgICB2YXIgbG9hZGVkTm9SZWFkeVN0YXRlID0gKHdpbmRvdyAmJiB3aW5kb3cuZWplY3RhKSB8fCAoIW5vZGUucmVhZHlTdGF0ZSAmJiBIb3dsZXIuX25hdmlnYXRvci5pc0NvY29vbkpTKTtcbiAgICAgICAgaWYgKG5vZGUucmVhZHlTdGF0ZSA+PSAzIHx8IGxvYWRlZE5vUmVhZHlTdGF0ZSkge1xuICAgICAgICAgIHBsYXlIdG1sNSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcbiAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgICAgIHZhciBsaXN0ZW5lciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgLy8gQmVnaW4gcGxheWJhY2suXG4gICAgICAgICAgICBwbGF5SHRtbDUoKTtcblxuICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgIG5vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcbiAgICAgICAgICB9O1xuICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc291bmQuX2lkO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQYXVzZSBwbGF5YmFjayBhbmQgc2F2ZSBjdXJyZW50IHBvc2l0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElEIChlbXB0eSB0byBwYXVzZSBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgcGF1c2U6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkIG9yIGEgcGxheSgpIHByb21pc2UgaXMgcGVuZGluZywgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHBhdXNlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwYXVzZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIHBhdXNlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCAmJiAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VsZi5zZWVrKGlkc1tpXSk7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291bmQgaGFzIGJlZW4gY3JlYXRlZC5cbiAgICAgICAgICAgICAgaWYgKCFzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AoMCk7XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZpcmUgdGhlIHBhdXNlIGV2ZW50LCB1bmxlc3MgYHRydWVgIGlzIHBhc3NlZCBhcyB0aGUgMm5kIGFyZ3VtZW50LlxuICAgICAgICBpZiAoIWFyZ3VtZW50c1sxXSkge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BhdXNlJywgc291bmQgPyBzb3VuZC5faWQgOiBudWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RvcCBwbGF5YmFjayBhbmQgcmVzZXQgdG8gc3RhcnQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHN0b3AgYWxsIGluIGdyb3VwKS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpbnRlcm5hbCBJbnRlcm5hbCBVc2U6IHRydWUgcHJldmVudHMgZXZlbnQgZmlyaW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oaWQsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gc3RvcCB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnc3RvcCcsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuc3RvcChpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgc3RvcHBlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCdzIEF1ZGlvQnVmZmVyU291cmNlTm9kZSBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5ub3RlT2ZmKDApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSB8fCBzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuY3VycmVudFRpbWUgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGF1c2UoKTtcblxuICAgICAgICAgICAgICAvLyBJZiB0aGlzIGlzIGEgbGl2ZSBzdHJlYW0sIHN0b3AgZG93bmxvYWQgb25jZSB0aGUgYXVkaW8gaXMgc3RvcHBlZC5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFyU291bmQoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc3RvcCcsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBNdXRlL3VubXV0ZSBhIHNpbmdsZSBzb3VuZCBvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBTZXQgdG8gdHJ1ZSB0byBtdXRlIGFuZCBmYWxzZSB0byB1bm11dGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBUaGUgc291bmQgSUQgdG8gdXBkYXRlIChvbWl0IHRvIG11dGUvdW5tdXRlIGFsbCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBtdXRlOiBmdW5jdGlvbihtdXRlZCwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBtdXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ211dGUnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLm11dGUobXV0ZWQsIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBhcHBseWluZyBtdXRlL3VubXV0ZSB0byBhbGwgc291bmRzLCB1cGRhdGUgdGhlIGdyb3VwJ3MgdmFsdWUuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICBpZiAodHlwZW9mIG11dGVkID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9tdXRlZDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBtdXRlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgc291bmQuX211dGVkID0gbXV0ZWQ7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgYWN0aXZlIGZhZGUgYW5kIHNldCB0aGUgdm9sdW1lIHRvIHRoZSBlbmQgdmFsdWUuXG4gICAgICAgICAgaWYgKHNvdW5kLl9pbnRlcnZhbCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoc291bmQuX2lkKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc291bmQuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSBIb3dsZXIuX211dGVkID8gdHJ1ZSA6IG11dGVkO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ211dGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSB2b2x1bWUgb2YgdGhpcyBzb3VuZCBvciBvZiB0aGUgSG93bCBncm91cC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgdm9sdW1lKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2b2x1bWUgdmFsdWUuXG4gICAgICogICB2b2x1bWUoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCB2b2x1bWUuXG4gICAgICogICB2b2x1bWUodm9sKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICB2b2x1bWUodm9sLCBpZCkgLT4gU2V0cyB0aGUgdm9sdW1lIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciB2b2wsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoZSB2YWx1ZSBvZiB0aGUgZ3JvdXBzJyB2b2x1bWUuXG4gICAgICAgIHJldHVybiBzZWxmLl92b2x1bWU7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxIHx8IGFyZ3MubGVuZ3RoID09PSAyICYmIHR5cGVvZiBhcmdzWzFdID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgdm9sdW1lLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIHZvbCA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdm9sdW1lLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHZvbHVtZSB3aGVuIGNhcGFibGUuXG4gICAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICd2b2x1bWUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi52b2x1bWUuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAgdm9sdW1lLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSBvbmUgb3IgYWxsIHZvbHVtZXMuXG4gICAgICAgIGlkID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8aWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgICAgc291bmQuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICAgIGlmICghYXJnc1syXSkge1xuICAgICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZFtpXSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUgJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS52b2x1bWUgPSB2b2wgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3ZvbHVtZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX3NvdW5kc1swXTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3ZvbHVtZSA6IDA7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBGYWRlIGEgY3VycmVudGx5IHBsYXlpbmcgc291bmQgYmV0d2VlbiB0d28gdm9sdW1lcyAoaWYgbm8gaWQgaXMgcGFzc2VkLCBhbGwgc291bmRzIHdpbGwgZmFkZSkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBmcm9tIFRoZSB2YWx1ZSB0byBmYWRlIGZyb20gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gdG8gICBUaGUgdm9sdW1lIHRvIGZhZGUgdG8gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbGVuICBUaW1lIGluIG1pbGxpc2Vjb25kcyB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICBUaGUgc291bmQgaWQgKG9taXQgdG8gZmFkZSBhbGwgc291bmRzKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGZhZGU6IGZ1bmN0aW9uKGZyb20sIHRvLCBsZW4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gZmFkZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnZmFkZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuZmFkZShmcm9tLCB0bywgbGVuLCBpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSB0by9mcm9tL2xlbiB2YWx1ZXMgYXJlIG51bWJlcnMuXG4gICAgICBmcm9tID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgcGFyc2VGbG9hdChmcm9tKSksIDEpO1xuICAgICAgdG8gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KHRvKSksIDEpO1xuICAgICAgbGVuID0gcGFyc2VGbG9hdChsZW4pO1xuXG4gICAgICAvLyBTZXQgdGhlIHZvbHVtZSB0byB0aGUgc3RhcnQgcG9zaXRpb24uXG4gICAgICBzZWxmLnZvbHVtZShmcm9tLCBpZCk7XG5cbiAgICAgIC8vIEZhZGUgdGhlIHZvbHVtZSBvZiBvbmUgb3IgYWxsIHNvdW5kcy5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhIGxpbmVhciBmYWRlIG9yIGZhbGwgYmFjayB0byB0aW1lb3V0cyB3aXRoIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAvLyBTdG9wIHRoZSBwcmV2aW91cyBmYWRlIGlmIG5vIHNwcml0ZSBpcyBiZWluZyB1c2VkIChvdGhlcndpc2UsIHZvbHVtZSBoYW5kbGVzIHRoaXMpLlxuICAgICAgICAgIGlmICghaWQpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbywgbGV0IHRoZSBuYXRpdmUgbWV0aG9kcyBkbyB0aGUgYWN0dWFsIGZhZGUuXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgIHZhciBjdXJyZW50VGltZSA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG4gICAgICAgICAgICB2YXIgZW5kID0gY3VycmVudFRpbWUgKyAobGVuIC8gMTAwMCk7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gZnJvbTtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUoZnJvbSwgY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0bywgZW5kKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9zdGFydEZhZGVJbnRlcnZhbChzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWRzW2ldLCB0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RhcnRzIHRoZSBpbnRlcm5hbCBpbnRlcnZhbCB0byBmYWRlIGEgc291bmQuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBzb3VuZCBSZWZlcmVuY2UgdG8gc291bmQgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGlzR3JvdXAgICBJZiB0cnVlLCBzZXQgdGhlIHZvbHVtZSBvbiB0aGUgZ3JvdXAuXG4gICAgICovXG4gICAgX3N0YXJ0RmFkZUludGVydmFsOiBmdW5jdGlvbihzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWQsIGlzR3JvdXApIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB2b2wgPSBmcm9tO1xuICAgICAgdmFyIGRpZmYgPSB0byAtIGZyb207XG4gICAgICB2YXIgc3RlcHMgPSBNYXRoLmFicyhkaWZmIC8gMC4wMSk7XG4gICAgICB2YXIgc3RlcExlbiA9IE1hdGgubWF4KDQsIChzdGVwcyA+IDApID8gbGVuIC8gc3RlcHMgOiBsZW4pO1xuICAgICAgdmFyIGxhc3RUaWNrID0gRGF0ZS5ub3coKTtcblxuICAgICAgLy8gU3RvcmUgdGhlIHZhbHVlIGJlaW5nIGZhZGVkIHRvLlxuICAgICAgc291bmQuX2ZhZGVUbyA9IHRvO1xuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSB2YWx1ZSBvbiBlYWNoIGludGVydmFsIHRpY2suXG4gICAgICBzb3VuZC5faW50ZXJ2YWwgPSBzZXRJbnRlcnZhbChmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgYmFzZWQgb24gdGhlIHRpbWUgc2luY2UgdGhlIGxhc3QgdGljay5cbiAgICAgICAgdmFyIHRpY2sgPSAoRGF0ZS5ub3coKSAtIGxhc3RUaWNrKSAvIGxlbjtcbiAgICAgICAgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuICAgICAgICB2b2wgKz0gZGlmZiAqIHRpY2s7XG5cbiAgICAgICAgLy8gUm91bmQgdG8gd2l0aGluIDIgZGVjaW1hbCBwb2ludHMuXG4gICAgICAgIHZvbCA9IE1hdGgucm91bmQodm9sICogMTAwKSAvIDEwMDtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHZvbHVtZSBpcyBpbiB0aGUgcmlnaHQgYm91bmRzLlxuICAgICAgICBpZiAoZGlmZiA8IDApIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1heCh0bywgdm9sKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1pbih0bywgdm9sKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoYW5nZSB0aGUgdm9sdW1lLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYudm9sdW1lKHZvbCwgc291bmQuX2lkLCB0cnVlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAncyB2b2x1bWUuXG4gICAgICAgIGlmIChpc0dyb3VwKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB0aGUgZmFkZSBpcyBjb21wbGV0ZSwgc3RvcCBpdCBhbmQgZmlyZSBldmVudC5cbiAgICAgICAgaWYgKCh0byA8IGZyb20gJiYgdm9sIDw9IHRvKSB8fCAodG8gPiBmcm9tICYmIHZvbCA+PSB0bykpIHtcbiAgICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgICAgc291bmQuX2ludGVydmFsID0gbnVsbDtcbiAgICAgICAgICBzb3VuZC5fZmFkZVRvID0gbnVsbDtcbiAgICAgICAgICBzZWxmLnZvbHVtZSh0bywgc291bmQuX2lkKTtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSwgc3RlcExlbik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEludGVybmFsIG1ldGhvZCB0aGF0IHN0b3BzIHRoZSBjdXJyZW50bHkgcGxheWluZyBmYWRlIHdoZW5cbiAgICAgKiBhIG5ldyBmYWRlIHN0YXJ0cywgdm9sdW1lIGlzIGNoYW5nZWQgb3IgdGhlIHNvdW5kIGlzIHN0b3BwZWQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfc3RvcEZhZGU6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQgJiYgc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgY2xlYXJJbnRlcnZhbChzb3VuZC5faW50ZXJ2YWwpO1xuICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICBzZWxmLnZvbHVtZShzb3VuZC5fZmFkZVRvLCBpZCk7XG4gICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgaWQpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgbG9vcCBwYXJhbWV0ZXIgb24gYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgbG9vcCgpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AobG9vcCkgLT4gU2V0cyB0aGUgbG9vcCB2YWx1ZSBmb3IgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICBsb29wKGxvb3AsIGlkKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL0Jvb2xlYW59IFJldHVybnMgc2VsZiBvciBjdXJyZW50IGxvb3AgdmFsdWUuXG4gICAgICovXG4gICAgbG9vcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciBsb29wLCBpZCwgc291bmQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGZvciBsb29wIGFuZCBpZC5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIGdyb3UncyBsb29wIHZhbHVlLlxuICAgICAgICByZXR1cm4gc2VsZi5fbG9vcDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBsb29wID0gYXJnc1swXTtcbiAgICAgICAgICBzZWxmLl9sb29wID0gbG9vcDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIGxvb3AgdmFsdWUuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fbG9vcCA6IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgbG9vcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbG9vcCA9IGxvb3A7XG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBsb29wO1xuICAgICAgICAgICAgaWYgKGxvb3ApIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wO1xuXG4gICAgICAgICAgICAgIC8vIElmIHBsYXlpbmcsIHJlc3RhcnQgcGxheWJhY2sgdG8gZW5zdXJlIGxvb3BpbmcgdXBkYXRlcy5cbiAgICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZHNbaV0pKSB7XG4gICAgICAgICAgICAgICAgc2VsZi5wYXVzZShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICAgIHNlbGYucGxheShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBwbGF5YmFjayByYXRlIG9mIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHJhdGUoKSAtPiBSZXR1cm5zIHRoZSBmaXJzdCBzb3VuZCBub2RlJ3MgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqICAgcmF0ZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKHJhdGUpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICByYXRlKHJhdGUsIGlkKSAtPiBTZXRzIHRoZSBwbGF5YmFjayByYXRlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICovXG4gICAgcmF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciByYXRlLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFdlIHdpbGwgc2ltcGx5IHJldHVybiB0aGUgY3VycmVudCByYXRlIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyByYXRlIHZhbHVlLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHBsYXliYWNrIHJhdGUgb3IgcmV0dXJuIHRoZSBjdXJyZW50IHZhbHVlLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiByYXRlID09PSAnbnVtYmVyJykge1xuICAgICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwbGF5YmFjayByYXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICdyYXRlJyxcbiAgICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYucmF0ZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCByYXRlLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3JhdGUgPSByYXRlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICAvLyBLZWVwIHRyYWNrIG9mIG91ciBwb3NpdGlvbiB3aGVuIHRoZSByYXRlIGNoYW5nZWQgYW5kIHVwZGF0ZSB0aGUgcGxheWJhY2tcbiAgICAgICAgICAgIC8vIHN0YXJ0IHBvc2l0aW9uIHNvIHdlIGNhbiBwcm9wZXJseSBhZGp1c3QgdGhlIHNlZWsgcG9zaXRpb24gZm9yIHRpbWUgZWxhcHNlZC5cbiAgICAgICAgICAgIGlmIChzZWxmLnBsYXlpbmcoaWRbaV0pKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBzZWxmLl93ZWJBdWRpbyA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgOiBzb3VuZC5fcGxheVN0YXJ0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc291bmQuX3JhdGUgPSByYXRlO1xuXG4gICAgICAgICAgICAvLyBDaGFuZ2UgdGhlIHBsYXliYWNrIHJhdGUuXG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUocmF0ZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBsYXliYWNrUmF0ZSA9IHJhdGU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFJlc2V0IHRoZSB0aW1lcnMuXG4gICAgICAgICAgICB2YXIgc2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICB2YXIgZHVyYXRpb24gPSAoKHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWs7XG4gICAgICAgICAgICB2YXIgdGltZW91dCA9IChkdXJhdGlvbiAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuXG4gICAgICAgICAgICAvLyBTdGFydCBhIG5ldyBlbmQgdGltZXIgaWYgc291bmQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gfHwgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZFtpXSk7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgncmF0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9yYXRlIDogc2VsZi5fcmF0ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHNlZWsgcG9zaXRpb24gb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgc2VlaygpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICogICBzZWVrKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoc2VlaykgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiB0aGUgZmlyc3Qgc291bmQgbm9kZS5cbiAgICAgKiAgIHNlZWsoc2VlaywgaWQpIC0+IFNldHMgdGhlIHNlZWsgcG9zaXRpb24gb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKi9cbiAgICBzZWVrOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHNlZWssIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2UgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGVyZSBpcyBubyBJRCwgYmFpbCBvdXQuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICByZXR1cm4gMDtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzZWVrIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmICh0eXBlb2Ygc2VlayA9PT0gJ251bWJlcicgJiYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzZWVrJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zZWVrLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiBzZWVrID49IDApIHtcbiAgICAgICAgICAvLyBQYXVzZSB0aGUgc291bmQgYW5kIHVwZGF0ZSBwb3NpdGlvbiBmb3IgcmVzdGFydGluZyBwbGF5YmFjay5cbiAgICAgICAgICB2YXIgcGxheWluZyA9IHNlbGYucGxheWluZyhpZCk7XG4gICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQsIHRydWUpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIE1vdmUgdGhlIHBvc2l0aW9uIG9mIHRoZSB0cmFjayBhbmQgY2FuY2VsIHRpbWVyLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VlaztcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgc2VlayBwb3NpdGlvbiBmb3IgSFRNTDUgQXVkaW8uXG4gICAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gU2VlayBhbmQgZW1pdCB3aGVuIHJlYWR5LlxuICAgICAgICAgIHZhciBzZWVrQW5kRW1pdCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgLy8gUmVzdGFydCB0aGUgcGxheWJhY2sgaWYgdGhlIHNvdW5kIHdhcyBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkLCB0cnVlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc2VlaycsIGlkKTtcbiAgICAgICAgICB9O1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIHBsYXkgbG9jayB0byBiZSB1bnNldCBiZWZvcmUgZW1pdHRpbmcgKEhUTUw1IEF1ZGlvKS5cbiAgICAgICAgICBpZiAocGxheWluZyAmJiAhc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciBlbWl0U2VlayA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgICAgICAgc2Vla0FuZEVtaXQoKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KGVtaXRTZWVrLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciByZWFsVGltZSA9IHNlbGYucGxheWluZyhpZCkgPyBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lIC0gc291bmQuX3BsYXlTdGFydCA6IDA7XG4gICAgICAgICAgICB2YXIgcmF0ZVNlZWsgPSBzb3VuZC5fcmF0ZVNlZWsgPyBzb3VuZC5fcmF0ZVNlZWsgLSBzb3VuZC5fc2VlayA6IDA7XG4gICAgICAgICAgICByZXR1cm4gc291bmQuX3NlZWsgKyAocmF0ZVNlZWsgKyByZWFsVGltZSAqIE1hdGguYWJzKHNvdW5kLl9yYXRlKSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fbm9kZS5jdXJyZW50VGltZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGEgc3BlY2lmaWMgc291bmQgaXMgY3VycmVudGx5IHBsYXlpbmcgb3Igbm90IChpZiBpZCBpcyBwcm92aWRlZCksIG9yIGNoZWNrIGlmIGF0IGxlYXN0IG9uZSBvZiB0aGUgc291bmRzIGluIHRoZSBncm91cCBpcyBwbGF5aW5nIG9yIG5vdC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCB0aGUgd2hvbGUgc291bmQgZ3JvdXAgaXMgY2hlY2tlZC5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufSBUcnVlIGlmIHBsYXlpbmcgYW5kIGZhbHNlIGlmIG5vdC5cbiAgICAgKi9cbiAgICBwbGF5aW5nOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBDaGVjayB0aGUgcGFzc2VkIHNvdW5kIElEIChpZiBhbnkpLlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gIXNvdW5kLl9wYXVzZWQgOiBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gT3RoZXJ3aXNlLCBsb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hlY2sgaWYgYW55IGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgdGhlIGR1cmF0aW9uIG9mIHRoaXMgc291bmQuIFBhc3NpbmcgYSBzb3VuZCBpZCB3aWxsIHJldHVybiB0aGUgc3ByaXRlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIGlkIHRvIGNoZWNrLiBJZiBub25lIGlzIHBhc3NlZCwgcmV0dXJuIGZ1bGwgc291cmNlIGR1cmF0aW9uLlxuICAgICAqIEByZXR1cm4ge051bWJlcn0gQXVkaW8gZHVyYXRpb24gaW4gc2Vjb25kcy5cbiAgICAgKi9cbiAgICBkdXJhdGlvbjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBkdXJhdGlvbiA9IHNlbGYuX2R1cmF0aW9uO1xuXG4gICAgICAvLyBJZiB3ZSBwYXNzIGFuIElELCBnZXQgdGhlIHNvdW5kIGFuZCByZXR1cm4gdGhlIHNwcml0ZSBsZW5ndGguXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGR1cmF0aW9uID0gc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdIC8gMTAwMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGR1cmF0aW9uO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm5zIHRoZSBjdXJyZW50IGxvYWRlZCBzdGF0ZSBvZiB0aGlzIEhvd2wuXG4gICAgICogQHJldHVybiB7U3RyaW5nfSAndW5sb2FkZWQnLCAnbG9hZGluZycsICdsb2FkZWQnXG4gICAgICovXG4gICAgc3RhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3N0YXRlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBVbmxvYWQgYW5kIGRlc3Ryb3kgdGhlIGN1cnJlbnQgSG93bCBvYmplY3QuXG4gICAgICogVGhpcyB3aWxsIGltbWVkaWF0ZWx5IHN0b3AgYWxsIHNvdW5kIGluc3RhbmNlcyBhdHRhY2hlZCB0byB0aGlzIGdyb3VwLlxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFN0b3AgcGxheWluZyBhbnkgYWN0aXZlIHNvdW5kcy5cbiAgICAgIHZhciBzb3VuZHMgPSBzZWxmLl9zb3VuZHM7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8c291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIFN0b3AgdGhlIHNvdW5kIGlmIGl0IGlzIGN1cnJlbnRseSBwbGF5aW5nLlxuICAgICAgICBpZiAoIXNvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgc2VsZi5zdG9wKHNvdW5kc1tpXS5faWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUmVtb3ZlIHRoZSBzb3VyY2Ugb3IgZGlzY29ubmVjdC5cbiAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIFNldCB0aGUgc291cmNlIHRvIDAtc2Vjb25kIHNpbGVuY2UgdG8gc3RvcCBhbnkgZG93bmxvYWRpbmcgKGV4Y2VwdCBpbiBJRSkuXG4gICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZHNbaV0uX25vZGUpO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIGFueSBldmVudCBsaXN0ZW5lcnMuXG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc291bmRzW2ldLl9lcnJvckZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNvdW5kc1tpXS5fbG9hZEZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc291bmRzW2ldLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gUmVsZWFzZSB0aGUgQXVkaW8gb2JqZWN0IGJhY2sgdG8gdGhlIHBvb2wuXG4gICAgICAgICAgSG93bGVyLl9yZWxlYXNlSHRtbDVBdWRpbyhzb3VuZHNbaV0uX25vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gRW1wdHkgb3V0IGFsbCBvZiB0aGUgbm9kZXMuXG4gICAgICAgIGRlbGV0ZSBzb3VuZHNbaV0uX25vZGU7XG5cbiAgICAgICAgLy8gTWFrZSBzdXJlIGFsbCB0aW1lcnMgYXJlIGNsZWFyZWQgb3V0LlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kc1tpXS5faWQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgdGhlIHJlZmVyZW5jZXMgaW4gdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAgdmFyIGluZGV4ID0gSG93bGVyLl9ob3dscy5pbmRleE9mKHNlbGYpO1xuICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgSG93bGVyLl9ob3dscy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZWxldGUgdGhpcyBzb3VuZCBmcm9tIHRoZSBjYWNoZSAoaWYgbm8gb3RoZXIgSG93bCBpcyB1c2luZyBpdCkuXG4gICAgICB2YXIgcmVtQ2FjaGUgPSB0cnVlO1xuICAgICAgZm9yIChpPTA7IGk8SG93bGVyLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoSG93bGVyLl9ob3dsc1tpXS5fc3JjID09PSBzZWxmLl9zcmMgfHwgc2VsZi5fc3JjLmluZGV4T2YoSG93bGVyLl9ob3dsc1tpXS5fc3JjKSA+PSAwKSB7XG4gICAgICAgICAgcmVtQ2FjaGUgPSBmYWxzZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY2FjaGUgJiYgcmVtQ2FjaGUpIHtcbiAgICAgICAgZGVsZXRlIGNhY2hlW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIGdsb2JhbCBlcnJvcnMuXG4gICAgICBIb3dsZXIubm9BdWRpbyA9IGZhbHNlO1xuXG4gICAgICAvLyBDbGVhciBvdXQgYHNlbGZgLlxuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmID0gbnVsbDtcblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIG9uY2UgIChJTlRFUk5BTCkgTWFya3MgZXZlbnQgdG8gZmlyZSBvbmx5IG9uY2UuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCwgb25jZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIGlmICh0eXBlb2YgZm4gPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgZXZlbnRzLnB1c2gob25jZSA/IHtpZDogaWQsIGZuOiBmbiwgb25jZTogb25jZX0gOiB7aWQ6IGlkLCBmbjogZm59KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBhIGN1c3RvbSBldmVudC4gQ2FsbCB3aXRob3V0IHBhcmFtZXRlcnMgdG8gcmVtb3ZlIGFsbCBldmVudHMuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIHJlbW92ZS4gTGVhdmUgZW1wdHkgdG8gcmVtb3ZlIGFsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IHJlbW92ZSBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvZmY6IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBBbGxvdyBwYXNzaW5nIGp1c3QgYW4gZXZlbnQgYW5kIElELlxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBmbjtcbiAgICAgICAgZm4gPSBudWxsO1xuICAgICAgfVxuXG4gICAgICBpZiAoZm4gfHwgaWQpIHtcbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGV2ZW50IHN0b3JlIGFuZCByZW1vdmUgdGhlIHBhc3NlZCBmdW5jdGlvbi5cbiAgICAgICAgZm9yIChpPTA7IGk8ZXZlbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgdmFyIGlzSWQgPSAoaWQgPT09IGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgaWYgKGZuID09PSBldmVudHNbaV0uZm4gJiYgaXNJZCB8fCAhZm4gJiYgaXNJZCkge1xuICAgICAgICAgICAgZXZlbnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldmVudCkge1xuICAgICAgICAvLyBDbGVhciBvdXQgYWxsIGV2ZW50cyBvZiB0aGlzIHR5cGUuXG4gICAgICAgIHNlbGZbJ19vbicgKyBldmVudF0gPSBbXTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIGV2ZXJ5IHR5cGUuXG4gICAgICAgIHZhciBrZXlzID0gT2JqZWN0LmtleXMoc2VsZik7XG4gICAgICAgIGZvciAoaT0wOyBpPGtleXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoKGtleXNbaV0uaW5kZXhPZignX29uJykgPT09IDApICYmIEFycmF5LmlzQXJyYXkoc2VsZltrZXlzW2ldXSkpIHtcbiAgICAgICAgICAgIHNlbGZba2V5c1tpXV0gPSBbXTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudCBhbmQgcmVtb3ZlIGl0IG9uY2UgZmlyZWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIGNhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSBsaXN0ZW4gdG8gZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb25jZTogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLm9uKGV2ZW50LCBmbiwgaWQsIDEpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRW1pdCBhbGwgZXZlbnRzIG9mIGEgc3BlY2lmaWMgdHlwZSBhbmQgcGFzcyB0aGUgc291bmQgaWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICAgU291bmQgSUQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBtc2cgICBNZXNzYWdlIHRvIGdvIHdpdGggZXZlbnQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW1pdDogZnVuY3Rpb24oZXZlbnQsIGlkLCBtc2cpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIGZpcmUgYWxsIGZ1bmN0aW9ucy5cbiAgICAgIGZvciAodmFyIGk9ZXZlbnRzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgLy8gT25seSBmaXJlIHRoZSBsaXN0ZW5lciBpZiB0aGUgY29ycmVjdCBJRCBpcyB1c2VkLlxuICAgICAgICBpZiAoIWV2ZW50c1tpXS5pZCB8fCBldmVudHNbaV0uaWQgPT09IGlkIHx8IGV2ZW50ID09PSAnbG9hZCcpIHtcbiAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKGZuKSB7XG4gICAgICAgICAgICBmbi5jYWxsKHRoaXMsIGlkLCBtc2cpO1xuICAgICAgICAgIH0uYmluZChzZWxmLCBldmVudHNbaV0uZm4pLCAwKTtcblxuICAgICAgICAgIC8vIElmIHRoaXMgZXZlbnQgd2FzIHNldHVwIHdpdGggYG9uY2VgLCByZW1vdmUgaXQuXG4gICAgICAgICAgaWYgKGV2ZW50c1tpXS5vbmNlKSB7XG4gICAgICAgICAgICBzZWxmLm9mZihldmVudCwgZXZlbnRzW2ldLmZuLCBldmVudHNbaV0uaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQYXNzIHRoZSBldmVudCB0eXBlIGludG8gbG9hZCBxdWV1ZSBzbyB0aGF0IGl0IGNhbiBjb250aW51ZSBzdGVwcGluZy5cbiAgICAgIHNlbGYuX2xvYWRRdWV1ZShldmVudCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBRdWV1ZSBvZiBhY3Rpb25zIGluaXRpYXRlZCBiZWZvcmUgdGhlIHNvdW5kIGhhcyBsb2FkZWQuXG4gICAgICogVGhlc2Ugd2lsbCBiZSBjYWxsZWQgaW4gc2VxdWVuY2UsIHdpdGggdGhlIG5leHQgb25seSBmaXJpbmdcbiAgICAgKiBhZnRlciB0aGUgcHJldmlvdXMgaGFzIGZpbmlzaGVkIGV4ZWN1dGluZyAoZXZlbiBpZiBhc3luYyBsaWtlIHBsYXkpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2xvYWRRdWV1ZTogZnVuY3Rpb24oZXZlbnQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX3F1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdmFyIHRhc2sgPSBzZWxmLl9xdWV1ZVswXTtcblxuICAgICAgICAvLyBSZW1vdmUgdGhpcyB0YXNrIGlmIGEgbWF0Y2hpbmcgZXZlbnQgd2FzIHBhc3NlZC5cbiAgICAgICAgaWYgKHRhc2suZXZlbnQgPT09IGV2ZW50KSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUuc2hpZnQoKTtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJ1biB0aGUgdGFzayBpZiBubyBldmVudCB0eXBlIGlzIHBhc3NlZC5cbiAgICAgICAgaWYgKCFldmVudCkge1xuICAgICAgICAgIHRhc2suYWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZpcmVkIHdoZW4gcGxheWJhY2sgZW5kcyBhdCB0aGUgZW5kIG9mIHRoZSBkdXJhdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW5kZWQ6IGZ1bmN0aW9uKHNvdW5kKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc3ByaXRlID0gc291bmQuX3Nwcml0ZTtcblxuICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIElFIGFuZCB0aGVyZSB3YXMgbmV0d29yayBsYXRlbmN5IHdlIG1heSBiZSBjbGlwcGluZ1xuICAgICAgLy8gYXVkaW8gYmVmb3JlIGl0IGNvbXBsZXRlcyBwbGF5aW5nLiBMZXRzIGNoZWNrIHRoZSBub2RlIHRvIG1ha2Ugc3VyZSBpdFxuICAgICAgLy8gYmVsaWV2ZXMgaXQgaGFzIGNvbXBsZXRlZCwgYmVmb3JlIGVuZGluZyB0aGUgcGxheWJhY2suXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbm9kZS5wYXVzZWQgJiYgIXNvdW5kLl9ub2RlLmVuZGVkICYmIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lIDwgc291bmQuX3N0b3ApIHtcbiAgICAgICAgc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgMTAwKTtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIFNob3VsZCB0aGlzIHNvdW5kIGxvb3A/XG4gICAgICB2YXIgbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcblxuICAgICAgLy8gRmlyZSB0aGUgZW5kZWQgZXZlbnQuXG4gICAgICBzZWxmLl9lbWl0KCdlbmQnLCBzb3VuZC5faWQpO1xuXG4gICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBmb3IgSFRNTDUgQXVkaW8gbG9vcC5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKS5wbGF5KHNvdW5kLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhpcyB0aW1lciBpZiBvbiBhIFdlYiBBdWRpbyBsb29wLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIGxvb3ApIHtcbiAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgIHZhciB0aW1lb3V0ID0gKChzb3VuZC5fc3RvcCAtIHNvdW5kLl9zdGFydCkgKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgIH1cblxuICAgICAgLy8gTWFyayB0aGUgbm9kZSBhcyBwYXVzZWQuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcblxuICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuXG4gICAgICAgIC8vIEF0dGVtcHQgdG8gYXV0by1zdXNwZW5kIEF1ZGlvQ29udGV4dCBpZiBubyBzb3VuZHMgYXJlIHN0aWxsIHBsYXlpbmcuXG4gICAgICAgIEhvd2xlci5fYXV0b1N1c3BlbmQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gV2hlbiB1c2luZyBhIHNwcml0ZSwgZW5kIHRoZSB0cmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc2VsZi5zdG9wKHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDbGVhciB0aGUgZW5kIHRpbWVyIGZvciBhIHNvdW5kIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElELlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFyVGltZXI6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmIChzZWxmLl9lbmRUaW1lcnNbaWRdKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSB0aW1lb3V0IG9yIHJlbW92ZSB0aGUgZW5kZWQgbGlzdGVuZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5fZW5kVGltZXJzW2lkXSAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9lbmRUaW1lcnNbaWRdKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbaWRdLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZGVsZXRlIHNlbGYuX2VuZFRpbWVyc1tpZF07XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gdGhlIHNvdW5kIGlkZW50aWZpZWQgYnkgdGhpcyBJRCwgb3IgcmV0dXJuIG51bGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBTb3VuZCBJRFxuICAgICAqIEByZXR1cm4ge09iamVjdH0gICAgU291bmQgb2JqZWN0IG9yIG51bGwuXG4gICAgICovXG4gICAgX3NvdW5kQnlJZDogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGZpbmQgdGhlIG9uZSB3aXRoIHRoaXMgSUQuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChpZCA9PT0gc2VsZi5fc291bmRzW2ldLl9pZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV07XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBpbmFjdGl2ZSBzb3VuZCBmcm9tIHRoZSBwb29sIG9yIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICogQHJldHVybiB7U291bmR9IFNvdW5kIHBsYXliYWNrIG9iamVjdC5cbiAgICAgKi9cbiAgICBfaW5hY3RpdmVTb3VuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIHNlbGYuX2RyYWluKCk7XG5cbiAgICAgIC8vIEZpbmQgdGhlIGZpcnN0IGluYWN0aXZlIG5vZGUgdG8gcmVjeWNsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fc291bmRzW2ldLnJlc2V0KCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaW5hY3RpdmUgbm9kZSB3YXMgZm91bmQsIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICByZXR1cm4gbmV3IFNvdW5kKHNlbGYpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBEcmFpbiBleGNlc3MgaW5hY3RpdmUgc291bmRzIGZyb20gdGhlIHBvb2wuXG4gICAgICovXG4gICAgX2RyYWluOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBsaW1pdCA9IHNlbGYuX3Bvb2w7XG4gICAgICB2YXIgY250ID0gMDtcbiAgICAgIHZhciBpID0gMDtcblxuICAgICAgLy8gSWYgdGhlcmUgYXJlIGxlc3Mgc291bmRzIHRoYW4gdGhlIG1heCBwb29sIHNpemUsIHdlIGFyZSBkb25lLlxuICAgICAgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGggPCBsaW1pdCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENvdW50IHRoZSBudW1iZXIgb2YgaW5hY3RpdmUgc291bmRzLlxuICAgICAgZm9yIChpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgY250Kys7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUmVtb3ZlIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMsIGdvaW5nIGluIHJldmVyc2Ugb3JkZXIuXG4gICAgICBmb3IgKGk9c2VsZi5fc291bmRzLmxlbmd0aCAtIDE7IGk+PTA7IGktLSkge1xuICAgICAgICBpZiAoY250IDw9IGxpbWl0KSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBhdWRpbyBzb3VyY2Ugd2hlbiB1c2luZyBXZWIgQXVkaW8uXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNlbGYuX3NvdW5kc1tpXS5fbm9kZSkge1xuICAgICAgICAgICAgc2VsZi5fc291bmRzW2ldLl9ub2RlLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gUmVtb3ZlIHNvdW5kcyB1bnRpbCB3ZSBoYXZlIHRoZSBwb29sIHNpemUuXG4gICAgICAgICAgc2VsZi5fc291bmRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjbnQtLTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgYWxsIElEJ3MgZnJvbSB0aGUgc291bmRzIHBvb2wuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBPbmx5IHJldHVybiBvbmUgSUQgaWYgb25lIGlzIHBhc3NlZC5cbiAgICAgKiBAcmV0dXJuIHtBcnJheX0gICAgQXJyYXkgb2YgSURzLlxuICAgICAqL1xuICAgIF9nZXRTb3VuZElkczogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgdmFyIGlkcyA9IFtdO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWRzLnB1c2goc2VsZi5fc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gaWRzO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIFtpZF07XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExvYWQgdGhlIHNvdW5kIGJhY2sgaW50byB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfcmVmcmVzaEJ1ZmZlcjogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdGhlIGJ1ZmZlciBzb3VyY2UgZm9yIHBsYXliYWNrLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlID0gSG93bGVyLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBjYWNoZVtzZWxmLl9zcmNdO1xuXG4gICAgICAvLyBDb25uZWN0IHRvIHRoZSBjb3JyZWN0IG5vZGUuXG4gICAgICBpZiAoc291bmQuX3Bhbm5lcikge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuY29ubmVjdChzb3VuZC5fcGFubmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9ub2RlKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgbG9vcGluZyBhbmQgcGxheWJhY2sgcmF0ZS5cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wID0gc291bmQuX2xvb3A7XG4gICAgICBpZiAoc291bmQuX2xvb3ApIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wIHx8IDA7XG4gICAgICB9XG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UucGxheWJhY2tSYXRlLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9yYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFByZXZlbnQgbWVtb3J5IGxlYWtzIGJ5IGNsZWFuaW5nIHVwIHRoZSBidWZmZXIgc291cmNlIGFmdGVyIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBTb3VuZCdzIGF1ZGlvIG5vZGUgY29udGFpbmluZyB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9jbGVhbkJ1ZmZlcjogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGlzSU9TID0gSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudmVuZG9yLmluZGV4T2YoJ0FwcGxlJykgPj0gMDtcblxuICAgICAgaWYgKCFub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgaWYgKEhvd2xlci5fc2NyYXRjaEJ1ZmZlciAmJiBub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5vbmVuZGVkID0gbnVsbDtcbiAgICAgICAgbm9kZS5idWZmZXJTb3VyY2UuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgaWYgKGlzSU9TKSB7XG4gICAgICAgICAgdHJ5IHsgbm9kZS5idWZmZXJTb3VyY2UuYnVmZmVyID0gSG93bGVyLl9zY3JhdGNoQnVmZmVyOyB9IGNhdGNoKGUpIHt9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIG5vZGUuYnVmZmVyU291cmNlID0gbnVsbDtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldCB0aGUgc291cmNlIHRvIGEgMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG5vZGUgQXVkaW8gbm9kZSB0byBjbGVhci5cbiAgICAgKi9cbiAgICBfY2xlYXJTb3VuZDogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIGNoZWNrSUUgPSAvTVNJRSB8VHJpZGVudFxcLy8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci51c2VyQWdlbnQpO1xuICAgICAgaWYgKCFjaGVja0lFKSB7XG4gICAgICAgIG5vZGUuc3JjID0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJztcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgc291bmQgb2JqZWN0LCB3aGljaCBlYWNoIG5vZGUgYXR0YWNoZWQgdG8gYSBIb3dsIGdyb3VwIGlzIGNvbnRhaW5lZCBpbi5cbiAgICogQHBhcmFtIHtPYmplY3R9IGhvd2wgVGhlIEhvd2wgcGFyZW50IGdyb3VwLlxuICAgKi9cbiAgdmFyIFNvdW5kID0gZnVuY3Rpb24oaG93bCkge1xuICAgIHRoaXMuX3BhcmVudCA9IGhvd2w7XG4gICAgdGhpcy5pbml0KCk7XG4gIH07XG4gIFNvdW5kLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IFNvdW5kIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBkZWZhdWx0IHBhcmFtZXRlcnMuXG4gICAgICBzZWxmLl9tdXRlZCA9IHBhcmVudC5fbXV0ZWQ7XG4gICAgICBzZWxmLl9sb29wID0gcGFyZW50Ll9sb29wO1xuICAgICAgc2VsZi5fdm9sdW1lID0gcGFyZW50Ll92b2x1bWU7XG4gICAgICBzZWxmLl9yYXRlID0gcGFyZW50Ll9yYXRlO1xuICAgICAgc2VsZi5fc2VlayA9IDA7XG4gICAgICBzZWxmLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fZW5kZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgIC8vIEdlbmVyYXRlIGEgdW5pcXVlIElEIGZvciB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgLy8gQWRkIGl0c2VsZiB0byB0aGUgcGFyZW50J3MgcG9vbC5cbiAgICAgIHBhcmVudC5fc291bmRzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIENyZWF0ZSB0aGUgbmV3IG5vZGUuXG4gICAgICBzZWxmLmNyZWF0ZSgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ3JlYXRlIGFuZCBzZXR1cCBhIG5ldyBzb3VuZCBvYmplY3QsIHdoZXRoZXIgSFRNTDUgQXVkaW8gb3IgV2ViIEF1ZGlvLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGNyZWF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuICAgICAgdmFyIHZvbHVtZSA9IChIb3dsZXIuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IHNlbGYuX3BhcmVudC5fbXV0ZWQpID8gMCA6IHNlbGYuX3ZvbHVtZTtcblxuICAgICAgaWYgKHBhcmVudC5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gQ3JlYXRlIHRoZSBnYWluIG5vZGUgZm9yIGNvbnRyb2xsaW5nIHZvbHVtZSAodGhlIHNvdXJjZSB3aWxsIGNvbm5lY3QgdG8gdGhpcykuXG4gICAgICAgIHNlbGYuX25vZGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNlbGYuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzZWxmLl9ub2RlLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHNlbGYuX25vZGUuY29ubmVjdChIb3dsZXIubWFzdGVyR2Fpbik7XG4gICAgICB9IGVsc2UgaWYgKCFIb3dsZXIubm9BdWRpbykge1xuICAgICAgICAvLyBHZXQgYW4gdW5sb2NrZWQgQXVkaW8gb2JqZWN0IGZyb20gdGhlIHBvb2wuXG4gICAgICAgIHNlbGYuX25vZGUgPSBIb3dsZXIuX29idGFpbkh0bWw1QXVkaW8oKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIGVycm9ycyAoaHR0cDovL2Rldi53My5vcmcvaHRtbDUvc3BlYy1hdXRob3Itdmlldy9zcGVjLmh0bWwjbWVkaWFlcnJvcikuXG4gICAgICAgIHNlbGYuX2Vycm9yRm4gPSBzZWxmLl9lcnJvckxpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzZWxmLl9lcnJvckZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciAnY2FucGxheXRocm91Z2gnIGV2ZW50IHRvIGxldCB1cyBrbm93IHRoZSBzb3VuZCBpcyByZWFkeS5cbiAgICAgICAgc2VsZi5fbG9hZEZuID0gc2VsZi5fbG9hZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc2VsZi5fbG9hZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciB0aGUgJ2VuZGVkJyBldmVudCBvbiB0aGUgc291bmQgdG8gYWNjb3VudCBmb3IgZWRnZS1jYXNlIHdoZXJlXG4gICAgICAgIC8vIGEgZmluaXRlIHNvdW5kIGhhcyBhIGR1cmF0aW9uIG9mIEluZmluaXR5LlxuICAgICAgICBzZWxmLl9lbmRGbiA9IHNlbGYuX2VuZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIFNldHVwIHRoZSBuZXcgYXVkaW8gbm9kZS5cbiAgICAgICAgc2VsZi5fbm9kZS5zcmMgPSBwYXJlbnQuX3NyYztcbiAgICAgICAgc2VsZi5fbm9kZS5wcmVsb2FkID0gcGFyZW50Ll9wcmVsb2FkID09PSB0cnVlID8gJ2F1dG8nIDogcGFyZW50Ll9wcmVsb2FkO1xuICAgICAgICBzZWxmLl9ub2RlLnZvbHVtZSA9IHZvbHVtZSAqIEhvd2xlci52b2x1bWUoKTtcblxuICAgICAgICAvLyBCZWdpbiBsb2FkaW5nIHRoZSBzb3VyY2UuXG4gICAgICAgIHNlbGYuX25vZGUubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVzZXQgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZCB0byB0aGUgb3JpZ2luYWwgc3RhdGUgKGZvciByZWN5Y2xlKS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICByZXNldDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgb2YgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3JhdGVTZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSBuZXcgSUQgc28gdGhhdCBpdCBpc24ndCBjb25mdXNlZCB3aXRoIHRoZSBwcmV2aW91cyBzb3VuZC5cbiAgICAgIHNlbGYuX2lkID0gKytIb3dsZXIuX2NvdW50ZXI7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlcnJvciBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZXJyb3JMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIEZpcmUgYW4gZXJyb3IgZXZlbnQgYW5kIHBhc3MgYmFjayB0aGUgY29kZS5cbiAgICAgIHNlbGYuX3BhcmVudC5fZW1pdCgnbG9hZGVycm9yJywgc2VsZi5faWQsIHNlbGYuX25vZGUuZXJyb3IgPyBzZWxmLl9ub2RlLmVycm9yLmNvZGUgOiAwKTtcblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gY2FucGxheXRocm91Z2ggbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2xvYWRMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSb3VuZCB1cCB0aGUgZHVyYXRpb24gdG8gYWNjb3VudCBmb3IgdGhlIGxvd2VyIHByZWNpc2lvbiBpbiBIVE1MNSBBdWRpby5cbiAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAvLyBTZXR1cCBhIHNwcml0ZSBpZiBub25lIGlzIGRlZmluZWQuXG4gICAgICBpZiAoT2JqZWN0LmtleXMocGFyZW50Ll9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICBwYXJlbnQuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBwYXJlbnQuX2R1cmF0aW9uICogMTAwMF19O1xuICAgICAgfVxuXG4gICAgICBpZiAocGFyZW50Ll9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgcGFyZW50Ll9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICBwYXJlbnQuX2VtaXQoJ2xvYWQnKTtcbiAgICAgICAgcGFyZW50Ll9sb2FkUXVldWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gZW5kZWQgbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2VuZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIE9ubHkgaGFuZGxlIHRoZSBgZW5kZWRgYCBldmVudCBpZiB0aGUgZHVyYXRpb24gaXMgSW5maW5pdHkuXG4gICAgICBpZiAocGFyZW50Ll9kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSBwYXJlbnQgZHVyYXRpb24gdG8gbWF0Y2ggdGhlIHJlYWwgYXVkaW8gZHVyYXRpb24uXG4gICAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgICBwYXJlbnQuX2R1cmF0aW9uID0gTWF0aC5jZWlsKHNlbGYuX25vZGUuZHVyYXRpb24gKiAxMCkgLyAxMDtcblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHNwcml0ZSB0aGF0IGNvcnJlc3BvbmRzIHRvIHRoZSByZWFsIGR1cmF0aW9uLlxuICAgICAgICBpZiAocGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID09PSBJbmZpbml0eSkge1xuICAgICAgICAgIHBhcmVudC5fc3ByaXRlLl9fZGVmYXVsdFsxXSA9IHBhcmVudC5fZHVyYXRpb24gKiAxMDAwO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSByZWd1bGFyIGVuZGVkIG1ldGhvZC5cbiAgICAgICAgcGFyZW50Ll9lbmRlZChzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyIHNpbmNlIHRoZSBkdXJhdGlvbiBpcyBub3cgY29ycmVjdC5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuICAgIH1cbiAgfTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgdmFyIGNhY2hlID0ge307XG5cbiAgLyoqXG4gICAqIEJ1ZmZlciBhIHNvdW5kIGZyb20gVVJMLCBEYXRhIFVSSSBvciBjYWNoZSBhbmQgZGVjb2RlIHRvIGF1ZGlvIHNvdXJjZSAoV2ViIEF1ZGlvIEFQSSkuXG4gICAqIEBwYXJhbSAge0hvd2x9IHNlbGZcbiAgICovXG4gIHZhciBsb2FkQnVmZmVyID0gZnVuY3Rpb24oc2VsZikge1xuICAgIHZhciB1cmwgPSBzZWxmLl9zcmM7XG5cbiAgICAvLyBDaGVjayBpZiB0aGUgYnVmZmVyIGhhcyBhbHJlYWR5IGJlZW4gY2FjaGVkIGFuZCB1c2UgaXQgaW5zdGVhZC5cbiAgICBpZiAoY2FjaGVbdXJsXSkge1xuICAgICAgLy8gU2V0IHRoZSBkdXJhdGlvbiBmcm9tIHRoZSBjYWNoZS5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gY2FjaGVbdXJsXS5kdXJhdGlvbjtcblxuICAgICAgLy8gTG9hZCB0aGUgc291bmQgaW50byB0aGlzIEhvd2wuXG4gICAgICBsb2FkU291bmQoc2VsZik7XG5cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoL15kYXRhOlteO10rO2Jhc2U2NCwvLnRlc3QodXJsKSkge1xuICAgICAgLy8gRGVjb2RlIHRoZSBiYXNlNjQgZGF0YSBVUkkgd2l0aG91dCBYSFIsIHNpbmNlIHNvbWUgYnJvd3NlcnMgZG9uJ3Qgc3VwcG9ydCBpdC5cbiAgICAgIHZhciBkYXRhID0gYXRvYih1cmwuc3BsaXQoJywnKVsxXSk7XG4gICAgICB2YXIgZGF0YVZpZXcgPSBuZXcgVWludDhBcnJheShkYXRhLmxlbmd0aCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8ZGF0YS5sZW5ndGg7ICsraSkge1xuICAgICAgICBkYXRhVmlld1tpXSA9IGRhdGEuY2hhckNvZGVBdChpKTtcbiAgICAgIH1cblxuICAgICAgZGVjb2RlQXVkaW9EYXRhKGRhdGFWaWV3LmJ1ZmZlciwgc2VsZik7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExvYWQgdGhlIGJ1ZmZlciBmcm9tIHRoZSBVUkwuXG4gICAgICB2YXIgeGhyID0gbmV3IFhNTEh0dHBSZXF1ZXN0KCk7XG4gICAgICB4aHIub3BlbihzZWxmLl94aHIubWV0aG9kLCB1cmwsIHRydWUpO1xuICAgICAgeGhyLndpdGhDcmVkZW50aWFscyA9IHNlbGYuX3hoci53aXRoQ3JlZGVudGlhbHM7XG4gICAgICB4aHIucmVzcG9uc2VUeXBlID0gJ2FycmF5YnVmZmVyJztcblxuICAgICAgLy8gQXBwbHkgYW55IGN1c3RvbSBoZWFkZXJzIHRvIHRoZSByZXF1ZXN0LlxuICAgICAgaWYgKHNlbGYuX3hoci5oZWFkZXJzKSB7XG4gICAgICAgIE9iamVjdC5rZXlzKHNlbGYuX3hoci5oZWFkZXJzKS5mb3JFYWNoKGZ1bmN0aW9uKGtleSkge1xuICAgICAgICAgIHhoci5zZXRSZXF1ZXN0SGVhZGVyKGtleSwgc2VsZi5feGhyLmhlYWRlcnNba2V5XSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB4aHIub25sb2FkID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBnZXQgYSBzdWNjZXNzZnVsIHJlc3BvbnNlIGJhY2suXG4gICAgICAgIHZhciBjb2RlID0gKHhoci5zdGF0dXMgKyAnJylbMF07XG4gICAgICAgIGlmIChjb2RlICE9PSAnMCcgJiYgY29kZSAhPT0gJzInICYmIGNvZGUgIT09ICczJykge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdGYWlsZWQgbG9hZGluZyBhdWRpbyBmaWxlIHdpdGggc3RhdHVzOiAnICsgeGhyLnN0YXR1cyArICcuJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZGVjb2RlQXVkaW9EYXRhKHhoci5yZXNwb25zZSwgc2VsZik7XG4gICAgICB9O1xuICAgICAgeGhyLm9uZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gSWYgdGhlcmUgaXMgYW4gZXJyb3IsIHN3aXRjaCB0byBIVE1MNSBBdWRpby5cbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5faHRtbDUgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICAgICAgZGVsZXRlIGNhY2hlW3VybF07XG4gICAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzYWZlWGhyU2VuZCh4aHIpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2VuZCB0aGUgWEhSIHJlcXVlc3Qgd3JhcHBlZCBpbiBhIHRyeS9jYXRjaC5cbiAgICogQHBhcmFtICB7T2JqZWN0fSB4aHIgWEhSIHRvIHNlbmQuXG4gICAqL1xuICB2YXIgc2FmZVhoclNlbmQgPSBmdW5jdGlvbih4aHIpIHtcbiAgICB0cnkge1xuICAgICAgeGhyLnNlbmQoKTtcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB4aHIub25lcnJvcigpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogRGVjb2RlIGF1ZGlvIGRhdGEgZnJvbSBhbiBhcnJheSBidWZmZXIuXG4gICAqIEBwYXJhbSAge0FycmF5QnVmZmVyfSBhcnJheWJ1ZmZlciBUaGUgYXVkaW8gZGF0YS5cbiAgICogQHBhcmFtICB7SG93bH0gICAgICAgIHNlbGZcbiAgICovXG4gIHZhciBkZWNvZGVBdWRpb0RhdGEgPSBmdW5jdGlvbihhcnJheWJ1ZmZlciwgc2VsZikge1xuICAgIC8vIEZpcmUgYSBsb2FkIGVycm9yIGlmIHNvbWV0aGluZyBicm9rZS5cbiAgICB2YXIgZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdEZWNvZGluZyBhdWRpbyBkYXRhIGZhaWxlZC4nKTtcbiAgICB9O1xuXG4gICAgLy8gTG9hZCB0aGUgc291bmQgb24gc3VjY2Vzcy5cbiAgICB2YXIgc3VjY2VzcyA9IGZ1bmN0aW9uKGJ1ZmZlcikge1xuICAgICAgaWYgKGJ1ZmZlciAmJiBzZWxmLl9zb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjYWNoZVtzZWxmLl9zcmNdID0gYnVmZmVyO1xuICAgICAgICBsb2FkU291bmQoc2VsZiwgYnVmZmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVycm9yKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIC8vIERlY29kZSB0aGUgYnVmZmVyIGludG8gYW4gYXVkaW8gc291cmNlLlxuICAgIGlmICh0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEubGVuZ3RoID09PSAxKSB7XG4gICAgICBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YShhcnJheWJ1ZmZlcikudGhlbihzdWNjZXNzKS5jYXRjaChlcnJvcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyLCBzdWNjZXNzLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIFNvdW5kIGlzIG5vdyBsb2FkZWQsIHNvIGZpbmlzaCBzZXR0aW5nIGV2ZXJ5dGhpbmcgdXAgYW5kIGZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IGJ1ZmZlciBUaGUgZGVjb2RlZCBidWZmZXIgc291bmQgc291cmNlLlxuICAgKi9cbiAgdmFyIGxvYWRTb3VuZCA9IGZ1bmN0aW9uKHNlbGYsIGJ1ZmZlcikge1xuICAgIC8vIFNldCB0aGUgZHVyYXRpb24uXG4gICAgaWYgKGJ1ZmZlciAmJiAhc2VsZi5fZHVyYXRpb24pIHtcbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gYnVmZmVyLmR1cmF0aW9uO1xuICAgIH1cblxuICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICBpZiAoT2JqZWN0LmtleXMoc2VsZi5fc3ByaXRlKS5sZW5ndGggPT09IDApIHtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBzZWxmLl9kdXJhdGlvbiAqIDEwMDBdfTtcbiAgICB9XG5cbiAgICAvLyBGaXJlIHRoZSBsb2FkZWQgZXZlbnQuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWQnKTtcbiAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2V0dXAgdGhlIGF1ZGlvIGNvbnRleHQgd2hlbiBhdmFpbGFibGUsIG9yIHN3aXRjaCB0byBIVE1MNSBBdWRpbyBtb2RlLlxuICAgKi9cbiAgdmFyIHNldHVwQXVkaW9Db250ZXh0ID0gZnVuY3Rpb24oKSB7XG4gICAgLy8gSWYgd2UgaGF2ZSBhbHJlYWR5IGRldGVjdGVkIHRoYXQgV2ViIEF1ZGlvIGlzbid0IHN1cHBvcnRlZCwgZG9uJ3QgcnVuIHRoaXMgc3RlcCBhZ2Fpbi5cbiAgICBpZiAoIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbyBhbmQgc2V0dXAgdGhlIEF1ZGlvQ29udGV4dCBpZiB3ZSBhcmUuXG4gICAgdHJ5IHtcbiAgICAgIGlmICh0eXBlb2YgQXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygd2Via2l0QXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IHdlYmtpdEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9IGNhdGNoKGUpIHtcbiAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIGF1ZGlvIGNvbnRleHQgY3JlYXRpb24gc3RpbGwgZmFpbGVkLCBzZXQgdXNpbmcgd2ViIGF1ZGlvIHRvIGZhbHNlLlxuICAgIGlmICghSG93bGVyLmN0eCkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBhIHdlYnZpZXcgaXMgYmVpbmcgdXNlZCBvbiBpT1M4IG9yIGVhcmxpZXIgKHJhdGhlciB0aGFuIHRoZSBicm93c2VyKS5cbiAgICAvLyBJZiBpdCBpcywgZGlzYWJsZSBXZWIgQXVkaW8gYXMgaXQgY2F1c2VzIGNyYXNoaW5nLlxuICAgIHZhciBpT1MgPSAoL2lQKGhvbmV8b2R8YWQpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnBsYXRmb3JtKSk7XG4gICAgdmFyIGFwcFZlcnNpb24gPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci5hcHBWZXJzaW9uLm1hdGNoKC9PUyAoXFxkKylfKFxcZCspXz8oXFxkKyk/Lyk7XG4gICAgdmFyIHZlcnNpb24gPSBhcHBWZXJzaW9uID8gcGFyc2VJbnQoYXBwVmVyc2lvblsxXSwgMTApIDogbnVsbDtcbiAgICBpZiAoaU9TICYmIHZlcnNpb24gJiYgdmVyc2lvbiA8IDkpIHtcbiAgICAgIHZhciBzYWZhcmkgPSAvc2FmYXJpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudC50b0xvd2VyQ2FzZSgpKTtcbiAgICAgIGlmIChIb3dsZXIuX25hdmlnYXRvciAmJiAhc2FmYXJpKSB7XG4gICAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ3JlYXRlIGFuZCBleHBvc2UgdGhlIG1hc3RlciBHYWluTm9kZSB3aGVuIHVzaW5nIFdlYiBBdWRpbyAodXNlZnVsIGZvciBwbHVnaW5zIG9yIGFkdmFuY2VkIHVzYWdlKS5cbiAgICBpZiAoSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4gPT09ICd1bmRlZmluZWQnKSA/IEhvd2xlci5jdHguY3JlYXRlR2Fpbk5vZGUoKSA6IEhvd2xlci5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShIb3dsZXIuX211dGVkID8gMCA6IEhvd2xlci5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluLmNvbm5lY3QoSG93bGVyLmN0eC5kZXN0aW5hdGlvbik7XG4gICAgfVxuXG4gICAgLy8gUmUtcnVuIHRoZSBzZXR1cCBvbiBIb3dsZXIuXG4gICAgSG93bGVyLl9zZXR1cCgpO1xuICB9O1xuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBBTUQgKEFzeW5jaHJvbm91cyBNb2R1bGUgRGVmaW5pdGlvbikgbGlicmFyaWVzIHN1Y2ggYXMgcmVxdWlyZS5qcy5cbiAgaWYgKHR5cGVvZiBkZWZpbmUgPT09ICdmdW5jdGlvbicgJiYgZGVmaW5lLmFtZCkge1xuICAgIGRlZmluZShbXSwgZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBIb3dsZXI6IEhvd2xlcixcbiAgICAgICAgSG93bDogSG93bFxuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBDb21tb25KUyBsaWJyYXJpZXMgc3VjaCBhcyBicm93c2VyaWZ5LlxuICBpZiAodHlwZW9mIGV4cG9ydHMgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZXhwb3J0cy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgZXhwb3J0cy5Ib3dsID0gSG93bDtcbiAgfVxuXG4gIC8vIEFkZCB0byBnbG9iYWwgaW4gTm9kZS5qcyAoZm9yIHRlc3RpbmcsIGV0YykuXG4gIGlmICh0eXBlb2YgZ2xvYmFsICE9PSAndW5kZWZpbmVkJykge1xuICAgIGdsb2JhbC5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgZ2xvYmFsLkhvd2xlciA9IEhvd2xlcjtcbiAgICBnbG9iYWwuSG93bCA9IEhvd2w7XG4gICAgZ2xvYmFsLlNvdW5kID0gU291bmQ7XG4gIH0gZWxzZSBpZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpIHsgIC8vIERlZmluZSBnbG9iYWxseSBpbiBjYXNlIEFNRCBpcyBub3QgYXZhaWxhYmxlIG9yIHVudXNlZC5cbiAgICB3aW5kb3cuSG93bGVyR2xvYmFsID0gSG93bGVyR2xvYmFsO1xuICAgIHdpbmRvdy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgd2luZG93Lkhvd2wgPSBIb3dsO1xuICAgIHdpbmRvdy5Tb3VuZCA9IFNvdW5kO1xuICB9XG59KSgpO1xuXG5cbi8qIVxuICogIFNwYXRpYWwgUGx1Z2luIC0gQWRkcyBzdXBwb3J0IGZvciBzdGVyZW8gYW5kIDNEIGF1ZGlvIHdoZXJlIFdlYiBBdWRpbyBpcyBzdXBwb3J0ZWQuXG4gKiAgXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvLyBTZXR1cCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuX3BvcyA9IFswLCAwLCAwXTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fb3JpZW50YXRpb24gPSBbMCwgMCwgLTEsIDAsIDEsIDBdO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogSGVscGVyIG1ldGhvZCB0byB1cGRhdGUgdGhlIHN0ZXJlbyBwYW5uaW5nIHBvc2l0aW9uIG9mIGFsbCBjdXJyZW50IEhvd2xzLlxuICAgKiBGdXR1cmUgSG93bHMgd2lsbCBub3QgdXNlIHRoaXMgdmFsdWUgdW5sZXNzIGV4cGxpY2l0bHkgc2V0LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiBBIHZhbHVlIG9mIC0xLjAgaXMgYWxsIHRoZSB3YXkgbGVmdCBhbmQgMS4wIGlzIGFsbCB0aGUgd2F5IHJpZ2h0LlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvTnVtYmVyfSAgICAgU2VsZiBvciBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4pIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgdXBkYXRlIHRoZWlyIHN0ZXJlbyBwYW5uaW5nLlxuICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgc2VsZi5faG93bHNbaV0uc3RlcmVvKHBhbik7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lciBpbiAzRCBjYXJ0ZXNpYW4gc3BhY2UuIFNvdW5kcyB1c2luZ1xuICAgKiAzRCBwb3NpdGlvbiB3aWxsIGJlIHJlbGF0aXZlIHRvIHRoZSBsaXN0ZW5lcidzIHBvc2l0aW9uLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggVGhlIHgtcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgVGhlIHktcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogVGhlIHotcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgU2VsZiBvciBjdXJyZW50IGxpc3RlbmVyIHBvc2l0aW9uLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5wb3MgPSBmdW5jdGlvbih4LCB5LCB6KSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9wb3NbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1syXSA6IHo7XG5cbiAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblguc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25ZLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWi5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0UG9zaXRpb24oc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBzZWxmLl9wb3M7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgbGlzdGVuZXIgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBzcGFjZS5cbiAgICogQSBmcm9udCBhbmQgdXAgdmVjdG9yIG11c3QgYmUgcHJvdmlkZWQuIFRoZSBmcm9udCBpcyB0aGUgZGlyZWN0aW9uIHRoZVxuICAgKiBmYWNlIG9mIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZywgYW5kIHVwIGlzIHRoZSBkaXJlY3Rpb24gdGhlIHRvcCBvZiB0aGVcbiAgICogbGlzdGVuZXIgaXMgcG9pbnRpbmcuIFRodXMsIHRoZXNlIHZhbHVlcyBhcmUgZXhwZWN0ZWQgdG8gYmUgYXQgcmlnaHQgYW5nbGVzXG4gICAqIGZyb20gZWFjaCBvdGhlci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4VXAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geVVwIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHpVcCBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHJldHVybiB7SG93bGVyL0FycmF5fSAgICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IG9yaWVudGF0aW9uIHZlY3RvcnMuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgdmFyIG9yID0gc2VsZi5fb3JpZW50YXRpb247XG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gb3JbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IG9yWzJdIDogejtcbiAgICB4VXAgPSAodHlwZW9mIHhVcCAhPT0gJ251bWJlcicpID8gb3JbM10gOiB4VXA7XG4gICAgeVVwID0gKHR5cGVvZiB5VXAgIT09ICdudW1iZXInKSA/IG9yWzRdIDogeVVwO1xuICAgIHpVcCA9ICh0eXBlb2YgelVwICE9PSAnbnVtYmVyJykgPyBvcls1XSA6IHpVcDtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHosIHhVcCwgeVVwLCB6VXBdO1xuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWC5zZXRUYXJnZXRBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFkuc2V0VGFyZ2V0QXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRaLnNldFRhcmdldEF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFguc2V0VGFyZ2V0QXRUaW1lKHhVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBZLnNldFRhcmdldEF0VGltZSh5VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWi5zZXRUYXJnZXRBdFRpbWUoelVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0T3JpZW50YXRpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBvcjtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQWRkIG5ldyBwcm9wZXJ0aWVzIHRvIHRoZSBjb3JlIGluaXQuXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgQ29yZSBpbml0IG1ldGhvZC5cbiAgICogQHJldHVybiB7SG93bH1cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gby5vcmllbnRhdGlvbiB8fCBbMSwgMCwgMF07XG4gICAgICBzZWxmLl9zdGVyZW8gPSBvLnN0ZXJlbyB8fCBudWxsO1xuICAgICAgc2VsZi5fcG9zID0gby5wb3MgfHwgbnVsbDtcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSB7XG4gICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8uY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJBbmdsZSA6IDM2MCxcbiAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiAwLFxuICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8uZGlzdGFuY2VNb2RlbCA6ICdpbnZlcnNlJyxcbiAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ubWF4RGlzdGFuY2UgOiAxMDAwMCxcbiAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiAnSFJURicsXG4gICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogMSxcbiAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiAxXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbnN0ZXJlbyA9IG8ub25zdGVyZW8gPyBbe2ZuOiBvLm9uc3RlcmVvfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucG9zID0gby5vbnBvcyA/IFt7Zm46IG8ub25wb3N9XSA6IFtdO1xuICAgICAgc2VsZi5fb25vcmllbnRhdGlvbiA9IG8ub25vcmllbnRhdGlvbiA/IFt7Zm46IG8ub25vcmllbnRhdGlvbn1dIDogW107XG5cbiAgICAgIC8vIENvbXBsZXRlIGluaXRpbGl6YXRpb24gd2l0aCBob3dsZXIuanMgY29yZSdzIGluaXQgZnVuY3Rpb24uXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcywgbyk7XG4gICAgfTtcbiAgfSkoSG93bC5wcm90b3R5cGUuaW5pdCk7XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHN0ZXJlbyBwYW5uaW5nIG9mIHRoZSBhdWRpbyBzb3VyY2UgZm9yIHRoaXMgc291bmQgb3IgYWxsIGluIHRoZSBncm91cC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBwYW4gIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuc3RlcmVvID0gZnVuY3Rpb24ocGFuLCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHN0ZXJlbyBwYW4gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3N0ZXJlbycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGVyZW8ocGFuLCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmb3IgUGFubmVyU3RlcmVvTm9kZSBzdXBwb3J0IGFuZCBmYWxsYmFjayB0byBQYW5uZXJOb2RlIGlmIGl0IGRvZXNuJ3QgZXhpc3QuXG4gICAgdmFyIHBhbm5lclR5cGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlU3RlcmVvUGFubmVyID09PSAndW5kZWZpbmVkJykgPyAnc3BhdGlhbCcgOiAnc3RlcmVvJztcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9zdGVyZW8gPSBwYW47XG4gICAgICAgIHNlbGYuX3BvcyA9IFtwYW4sIDAsIDBdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3N0ZXJlbztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHN0cmVvIHBhbm5pbmcgb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHBhbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fc3RlcmVvID0gcGFuO1xuICAgICAgICAgIHNvdW5kLl9wb3MgPSBbcGFuLCAwLCAwXTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gSWYgd2UgYXJlIGZhbGxpbmcgYmFjaywgbWFrZSBzdXJlIHRoZSBwYW5uaW5nTW9kZWwgaXMgZXF1YWxwb3dlci5cbiAgICAgICAgICAgIHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCA9ICdlcXVhbHBvd2VyJztcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8ICFzb3VuZC5fcGFubmVyLnBhbikge1xuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgcGFubmVyVHlwZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwYW5uZXJUeXBlID09PSAnc3BhdGlhbCcpIHtcbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24ocGFuLCAwLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUocGFuLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdzdGVyZW8nLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fc3RlcmVvO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIDNEIHNwYXRpYWwgcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBncm91cCByZWxhdGl2ZSB0byB0aGUgZ2xvYmFsIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgcG9zaXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHosIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2UgcG9zaXRpb24gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3BvcycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5wb3MoeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IDAgOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IC0wLjUgOiB6O1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3BhdGlhbCBwb3NpdGlvbiBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fcG9zID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgcG9zaXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8IHNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdwb3MnLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fcG9zO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgYXVkaW8gc291cmNlIGlzIHBvaW50aW5nIGluIHRoZSAzRCBjYXJ0ZXNpYW4gY29vcmRpbmF0ZVxuICAgKiBzcGFjZS4gRGVwZW5kaW5nIG9uIGhvdyBkaXJlY3Rpb24gdGhlIHNvdW5kIGlzLCBiYXNlZCBvbiB0aGUgYGNvbmVgIGF0dHJpYnV0ZXMsXG4gICAqIGEgc291bmQgcG9pbnRpbmcgYXdheSBmcm9tIHRoZSBsaXN0ZW5lciBjYW4gYmUgcXVpZXQgb3Igc2lsZW50LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgb3JpZW50YXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBvcmllbnRhdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnb3JpZW50YXRpb24nLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYub3JpZW50YXRpb24oeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9vcmllbnRhdGlvblsyXSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIG9yaWVudGF0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6XTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgb3JpZW50YXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIpIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcG9zID0gc2VsZi5fcG9zIHx8IFswLCAwLCAtMC41XTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdvcmllbnRhdGlvbicsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9vcmllbnRhdGlvbjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBwYW5uZXIgbm9kZSdzIGF0dHJpYnV0ZXMgZm9yIGEgc291bmQgb3IgZ3JvdXAgb2Ygc291bmRzLlxuICAgKiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxsIHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICogICBwYW5uZXJBdHRyKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihvKSAtPiBTZXQncyB0aGUgdmFsdWVzIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgKiAgIHBhbm5lckF0dHIobywgaWQpIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgKlxuICAgKiAgIEF0dHJpYnV0ZXM6XG4gICAqICAgICBjb25lSW5uZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIGluc2lkZSBvZiB3aGljaCB0aGVyZSB3aWxsIGJlIG5vIHZvbHVtZSByZWR1Y3Rpb24uXG4gICAqICAgICBjb25lT3V0ZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIG91dHNpZGUgb2Ygd2hpY2ggdGhlIHZvbHVtZSB3aWxsIGJlIHJlZHVjZWQgdG8gYSBjb25zdGFudCB2YWx1ZSBvZiBgY29uZU91dGVyR2FpbmAuXG4gICAqICAgICBjb25lT3V0ZXJHYWluIC0gKDAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgdGhlIGdhaW4gb3V0c2lkZSBvZiB0aGVcbiAgICogICAgICAgICAgICAgICAgICAgICBgY29uZU91dGVyQW5nbGVgLiBJdCBpcyBhIGxpbmVhciB2YWx1ZSBpbiB0aGUgcmFuZ2UgYFswLCAxXWAuXG4gICAqICAgICBkaXN0YW5jZU1vZGVsIC0gKCdpbnZlcnNlJyBieSBkZWZhdWx0KSBEZXRlcm1pbmVzIGFsZ29yaXRobSB1c2VkIHRvIHJlZHVjZSB2b2x1bWUgYXMgYXVkaW8gbW92ZXMgYXdheSBmcm9tXG4gICAqICAgICAgICAgICAgICAgICAgICAgbGlzdGVuZXIuIENhbiBiZSBgbGluZWFyYCwgYGludmVyc2VgIG9yIGBleHBvbmVudGlhbC5cbiAgICogICAgIG1heERpc3RhbmNlIC0gKDEwMDAwIGJ5IGRlZmF1bHQpIFRoZSBtYXhpbXVtIGRpc3RhbmNlIGJldHdlZW4gc291cmNlIGFuZCBsaXN0ZW5lciwgYWZ0ZXIgd2hpY2ggdGhlIHZvbHVtZVxuICAgKiAgICAgICAgICAgICAgICAgICB3aWxsIG5vdCBiZSByZWR1Y2VkIGFueSBmdXJ0aGVyLlxuICAgKiAgICAgcmVmRGlzdGFuY2UgLSAoMSBieSBkZWZhdWx0KSBBIHJlZmVyZW5jZSBkaXN0YW5jZSBmb3IgcmVkdWNpbmcgdm9sdW1lIGFzIHNvdXJjZSBtb3ZlcyBmdXJ0aGVyIGZyb20gdGhlIGxpc3RlbmVyLlxuICAgKiAgICAgICAgICAgICAgICAgICBUaGlzIGlzIHNpbXBseSBhIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgaGFzIGEgZGlmZmVyZW50IGVmZmVjdCBkZXBlbmRpbmcgb24gd2hpY2ggbW9kZWxcbiAgICogICAgICAgICAgICAgICAgICAgaXMgdXNlZCBhbmQgdGhlIHNjYWxlIG9mIHlvdXIgY29vcmRpbmF0ZXMuIEdlbmVyYWxseSwgdm9sdW1lIHdpbGwgYmUgZXF1YWwgdG8gMSBhdCB0aGlzIGRpc3RhbmNlLlxuICAgKiAgICAgcm9sbG9mZkZhY3RvciAtICgxIGJ5IGRlZmF1bHQpIEhvdyBxdWlja2x5IHRoZSB2b2x1bWUgcmVkdWNlcyBhcyBzb3VyY2UgbW92ZXMgZnJvbSBsaXN0ZW5lci4gVGhpcyBpcyBzaW1wbHkgYVxuICAgKiAgICAgICAgICAgICAgICAgICAgIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgY2FuIGJlIGluIHRoZSByYW5nZSBvZiBgWzAsIDFdYCB3aXRoIGBsaW5lYXJgIGFuZCBgWzAsIFx1MjIxRV1gXG4gICAqICAgICAgICAgICAgICAgICAgICAgd2l0aCBgaW52ZXJzZWAgYW5kIGBleHBvbmVudGlhbGAuXG4gICAqICAgICBwYW5uaW5nTW9kZWwgLSAoJ0hSVEYnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgd2hpY2ggc3BhdGlhbGl6YXRpb24gYWxnb3JpdGhtIGlzIHVzZWQgdG8gcG9zaXRpb24gYXVkaW8uXG4gICAqICAgICAgICAgICAgICAgICAgICAgQ2FuIGJlIGBIUlRGYCBvciBgZXF1YWxwb3dlcmAuXG4gICAqXG4gICAqIEByZXR1cm4ge0hvd2wvT2JqZWN0fSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCBwYW5uZXIgYXR0cmlidXRlcy5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBhbm5lckF0dHIgPSBmdW5jdGlvbigpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgdmFyIG8sIGlkLCBzb3VuZDtcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgIHJldHVybiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgIGlmICh0eXBlb2YgYXJnc1swXSA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgbyA9IGFyZ3NbMF07XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91J3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgaWYgKCFvLnBhbm5lckF0dHIpIHtcbiAgICAgICAgICAgIG8ucGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IG8uY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiBvLmNvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgICAgICBjb25lT3V0ZXJHYWluOiBvLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IG8uZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgICAgbWF4RGlzdGFuY2U6IG8ubWF4RGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJlZkRpc3RhbmNlOiBvLnJlZkRpc3RhbmNlLFxuICAgICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiBvLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICAgIHBhbm5pbmdNb2RlbDogby5wYW5uaW5nTW9kZWxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZSA6IHNlbGYuX2NvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlIDogc2VsZi5fY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gOiBzZWxmLl9jb25lT3V0ZXJHYWluLFxuICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsIDogc2VsZi5fZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5tYXhEaXN0YW5jZSA6IHNlbGYuX21heERpc3RhbmNlLFxuICAgICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJlZkRpc3RhbmNlIDogc2VsZi5fcmVmRGlzdGFuY2UsXG4gICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgOiBzZWxmLl9yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsIDogc2VsZi5fcGFubmluZ01vZGVsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoaXMgc291bmQncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3Bhbm5lckF0dHIgOiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgIG8gPSBhcmdzWzBdO1xuICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHRoZSB2YWx1ZXMgb2YgdGhlIHNwZWNpZmllZCBzb3VuZHMuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgLy8gTWVyZ2UgdGhlIG5ldyB2YWx1ZXMgaW50byB0aGUgc291bmQuXG4gICAgICAgIHZhciBwYSA9IHNvdW5kLl9wYW5uZXJBdHRyO1xuICAgICAgICBwYSA9IHtcbiAgICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8uY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lSW5uZXJBbmdsZSA6IHBhLmNvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogcGEuY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiBwYS5jb25lT3V0ZXJHYWluLFxuICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogcGEuZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IHBhLm1heERpc3RhbmNlLFxuICAgICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogcGEucmVmRGlzdGFuY2UsXG4gICAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiBwYS5yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmluZ01vZGVsIDogcGEucGFubmluZ01vZGVsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGlmIG9uZSBkb2Vzbid0IGFscmVhZHkgZXhpc3QuXG4gICAgICAgIHZhciBwYW5uZXIgPSBzb3VuZC5fcGFubmVyO1xuICAgICAgICBpZiAoIXBhbm5lcikge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBoYXZlIGEgcG9zaXRpb24gdG8gc2V0dXAgdGhlIG5vZGUgd2l0aC5cbiAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZS5cbiAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICBwYW5uZXIgPSBzb3VuZC5fcGFubmVyXG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhbm5lciB2YWx1ZXMgb3IgY3JlYXRlIGEgbmV3IHBhbm5lciBpZiBub25lIGV4aXN0cy5cbiAgICAgICAgcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gcGEuY29uZUlubmVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJBbmdsZSA9IHBhLmNvbmVPdXRlckFuZ2xlO1xuICAgICAgICBwYW5uZXIuY29uZU91dGVyR2FpbiA9IHBhLmNvbmVPdXRlckdhaW47XG4gICAgICAgIHBhbm5lci5kaXN0YW5jZU1vZGVsID0gcGEuZGlzdGFuY2VNb2RlbDtcbiAgICAgICAgcGFubmVyLm1heERpc3RhbmNlID0gcGEubWF4RGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yZWZEaXN0YW5jZSA9IHBhLnJlZkRpc3RhbmNlO1xuICAgICAgICBwYW5uZXIucm9sbG9mZkZhY3RvciA9IHBhLnJvbGxvZmZGYWN0b3I7XG4gICAgICAgIHBhbm5lci5wYW5uaW5nTW9kZWwgPSBwYS5wYW5uaW5nTW9kZWw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgU291bmQgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIFNvdW5kIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5pbml0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IHBhcmVudC5fb3JpZW50YXRpb247XG4gICAgICBzZWxmLl9zdGVyZW8gPSBwYXJlbnQuX3N0ZXJlbztcbiAgICAgIHNlbGYuX3BvcyA9IHBhcmVudC5fcG9zO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHBhcmVudC5fcGFubmVyQXR0cjtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlIFNvdW5kJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIF9zdXBlci5jYWxsKHRoaXMpO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfVxuICAgIH07XG4gIH0pKFNvdW5kLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogT3ZlcnJpZGUgdGhlIFNvdW5kLnJlc2V0IG1ldGhvZCB0byBjbGVhbiB1cCBwcm9wZXJ0aWVzIGZyb20gdGhlIHNwYXRpYWwgcGx1Z2luLlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIFNvdW5kIHJlc2V0IG1ldGhvZC5cbiAgICogQHJldHVybiB7U291bmR9XG4gICAqL1xuICBTb3VuZC5wcm90b3R5cGUucmVzZXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUmVzZXQgYWxsIHNwYXRpYWwgcGx1Z2luIHByb3BlcnRpZXMgb24gdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wYW5uZXIpIHtcbiAgICAgICAgLy8gRGlzY29ubmVjdCB0aGUgcGFubmVyLlxuICAgICAgICBzZWxmLl9wYW5uZXIuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgc2VsZi5fcGFubmVyID0gdW5kZWZpbmVkO1xuICAgICAgICBwYXJlbnQuX3JlZnJlc2hCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbXBsZXRlIHJlc2V0dGluZyBvZiB0aGUgc291bmQuXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcyk7XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLnJlc2V0KTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZSBhbmQgc2F2ZSBpdCBvbiB0aGUgc291bmQuXG4gICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBTcGVjaWZpYyBzb3VuZCB0byBzZXR1cCBwYW5uaW5nIG9uLlxuICAgKiBAcGFyYW0ge1N0cmluZ30gdHlwZSBUeXBlIG9mIHBhbm5lciB0byBjcmVhdGU6ICdzdGVyZW8nIG9yICdzcGF0aWFsJy5cbiAgICovXG4gIHZhciBzZXR1cFBhbm5lciA9IGZ1bmN0aW9uKHNvdW5kLCB0eXBlKSB7XG4gICAgdHlwZSA9IHR5cGUgfHwgJ3NwYXRpYWwnO1xuXG4gICAgLy8gQ3JlYXRlIHRoZSBuZXcgcGFubmVyIG5vZGUuXG4gICAgaWYgKHR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgc291bmQuX3Bhbm5lciA9IEhvd2xlci5jdHguY3JlYXRlUGFubmVyKCk7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZUlubmVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZU91dGVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckdhaW4gPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJHYWluO1xuICAgICAgc291bmQuX3Bhbm5lci5kaXN0YW5jZU1vZGVsID0gc291bmQuX3Bhbm5lckF0dHIuZGlzdGFuY2VNb2RlbDtcbiAgICAgIHNvdW5kLl9wYW5uZXIubWF4RGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5tYXhEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucmVmRGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5yZWZEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucm9sbG9mZkZhY3RvciA9IHNvdW5kLl9wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3I7XG4gICAgICBzb3VuZC5fcGFubmVyLnBhbm5pbmdNb2RlbCA9IHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbDtcblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24oc291bmQuX3Bvc1swXSwgc291bmQuX3Bvc1sxXSwgc291bmQuX3Bvc1syXSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblswXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsyXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHNvdW5kLl9vcmllbnRhdGlvblswXSwgc291bmQuX29yaWVudGF0aW9uWzFdLCBzb3VuZC5fb3JpZW50YXRpb25bMl0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFuLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9zdGVyZW8sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgIH1cblxuICAgIHNvdW5kLl9wYW5uZXIuY29ubmVjdChzb3VuZC5fbm9kZSk7XG5cbiAgICAvLyBVcGRhdGUgdGhlIGNvbm5lY3Rpb25zLlxuICAgIGlmICghc291bmQuX3BhdXNlZCkge1xuICAgICAgc291bmQuX3BhcmVudC5wYXVzZShzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkLCB0cnVlKTtcbiAgICB9XG4gIH07XG59KSgpO1xuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEVmZmVjdENvbXBvc2VyIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL0VmZmVjdENvbXBvc2VyLmpzJztcbmltcG9ydCB7IFJlbmRlclBhc3MgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvUmVuZGVyUGFzcy5qcyc7XG5pbXBvcnQgeyBVbnJlYWxCbG9vbVBhc3MgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvVW5yZWFsQmxvb21QYXNzLmpzJztcbmltcG9ydCB7IE91dHB1dFBhc3MgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvT3V0cHV0UGFzcy5qcyc7XG5pbXBvcnQgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuL2F1ZGlvL1NvdW5kTWFuYWdlcic7XG5pbXBvcnQgeyBTUEVDSU1FTl9ERUZTIH0gZnJvbSAnLi9kYXRhL215Y29sb2d5JztcbmltcG9ydCB7IGxvYWRQcm9maWxlLCBzYXZlUHJvZmlsZSwgU2F2ZWRQcm9maWxlLCBzZXRUb3VjaENvbnRyb2xzIH0gZnJvbSAnLi9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lSGFuZGxlLCBHYW1lU2NyZWVuLCBHYW1lU3RhdGVTbmFwc2hvdCwgTW9ycGhvbG9neUlkLCBXb3JsZFNwZWNpbWVuU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE92ZXJsYXlVSSB9IGZyb20gJy4vdWkvT3ZlcmxheVVJJztcbmltcG9ydCB7IEJBTExPT05fUEFELCBDb3ZlRW52aXJvbm1lbnQsIGdldFRlcnJhaW5IZWlnaHQsIFJBSU5fRFJVTV9QT1MsIFdBVEVSX0xFVkVMIH0gZnJvbSAnLi93b3JsZC9UZXJyYWluJztcbmltcG9ydCB7IFNwZWNpbWVuVmlzdWFsLCBXb3JsZEVudGl0aWVzIH0gZnJvbSAnLi93b3JsZC9Xb3JsZEVudGl0aWVzJztcblxuY29uc3QgU1BPUkVTX1JFUVVJUkVEX1RPX0VTQ0FQRSA9IDg7XG5jb25zdCBEUllfRFVSQVRJT04gPSAzNDtcbmNvbnN0IFJBSU5fRFVSQVRJT04gPSAyMDtcblxuZXhwb3J0IGNsYXNzIE15Y29yYWxHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwcml2YXRlIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHJpdmF0ZSBjYW1lcmE6IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhO1xuICBwcml2YXRlIGNvbXBvc2VyOiBFZmZlY3RDb21wb3NlcjtcbiAgcHJpdmF0ZSBibG9vbVBhc3M6IFVucmVhbEJsb29tUGFzcztcbiAgcHJpdmF0ZSB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuICBwcml2YXRlIHN1bkxpZ2h0OiBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0O1xuICBwcml2YXRlIGhlbWlMaWdodDogVEhSRUUuSGVtaXNwaGVyZUxpZ2h0O1xuICBwcml2YXRlIGZvZzogVEhSRUUuRm9nRXhwMjtcblxuICBwcml2YXRlIGVudjogQ292ZUVudmlyb25tZW50O1xuICBwcml2YXRlIGVudGl0aWVzOiBXb3JsZEVudGl0aWVzO1xuICBwcml2YXRlIHNvdW5kID0gbmV3IFNvdW5kTWFuYWdlcigpO1xuICBwcml2YXRlIHVpOiBPdmVybGF5VUk7XG5cbiAgcHJpdmF0ZSB1bmRlcndhdGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndW5kZXJ3YXRlci12aWduZXR0ZScpO1xuICBwcml2YXRlIHJhaW5FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYWluLXZpZ25ldHRlJyk7XG4gIHByaXZhdGUgbGVuc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlbnMtdmlnbmV0dGUnKTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGNyYWJTdGVhbHMgPSAwO1xuICBwcml2YXRlIGVsYXBzZWRTZWNvbmRzID0gMDtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG5cbiAgcHJpdmF0ZSByYWluQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgcmFpbkNvdW50ZG93biA9IDI2O1xuICBwcml2YXRlIHJhaW5GYWN0b3IgPSAwO1xuXG4gIHByaXZhdGUgbGVuc0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGpvdXJuYWxPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgaW5zcGVjdGluZ1NwZWM6IFNwZWNpbWVuVmlzdWFsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmFsbG9vbkxpZnRvZmZUaW1lciA9IC0xO1xuICBwcml2YXRlIHVubG9ja2VkSWRzID0gbmV3IFNldDxNb3JwaG9sb2d5SWQ+KCk7XG4gIHByaXZhdGUgcHJvZmlsZTogU2F2ZWRQcm9maWxlID0geyBiZXN0VGltZVNlY29uZHM6IG51bGwsIGJlc3RTY29yZTogMCwgdW5sb2NrZWRTdGlja2VyczogW10gfTtcblxuICAvLyBQbGF5ZXIgc3RhdGVcbiAgcHJpdmF0ZSBwbGF5ZXJQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygtNCwgMi4yLCAwLjUpO1xuICBwcml2YXRlIHBsYXllclZlbCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgeWF3ID0gLTAuMzU7IC8vIEZhY2luZyBsYWdvb24gJiBjbGlmZnNpZGUgYmFsbG9vbiBzaWdodGxpbmVcbiAgcHJpdmF0ZSBwaXRjaCA9IC0wLjA1O1xuICBwcml2YXRlIHVuZGVyd2F0ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvbkdyb3VuZCA9IHRydWU7XG5cbiAgLy8gSW5wdXQgc3RhdGVcbiAgcHJpdmF0ZSBrZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcG9pbnRlckxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdMb29rID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFBvaW50ZXJYID0gMDtcbiAgcHJpdmF0ZSBsYXN0UG9pbnRlclkgPSAwO1xuXG4gIHByaXZhdGUgbmVhcmVzdFRhcmdldDpcbiAgICB8IHsgdHlwZTogJ3NwZWNpbWVuJzsgc3BlYzogU3BlY2ltZW5WaXN1YWw7IGRpc3Q6IG51bWJlciB9XG4gICAgfCB7IHR5cGU6ICdkcnVtJzsgZGlzdDogbnVtYmVyIH1cbiAgICB8IHsgdHlwZTogJ2JhbGxvb24nOyBkaXN0OiBudW1iZXIgfVxuICAgIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgdWlSb290OiBIVE1MRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7IGNhbnZhcywgYW50aWFsaWFzOiB0cnVlLCBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8sIDIpKTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDg7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLmZvZyA9IG5ldyBUSFJFRS5Gb2dFeHAyKDB4M2ZhMGU4LCAwLjAwMTYpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gdGhpcy5mb2c7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudD8uY2xpZW50V2lkdGggfHwgd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ/LmNsaWVudEhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW1lcmEgPSBuZXcgVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmEoNzAsIHcgLyBoLCAwLjEsIDMyMCk7XG4gICAgdGhpcy5jYW1lcmEucm90YXRpb24ub3JkZXIgPSAnWVhaJztcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmNhbWVyYSk7XG5cbiAgICAvLyBQaHlzaWNhbCBsaWdodGluZzogc3VubnkgYXJjaGlwZWxhZ2ljIGhlbWlzcGhlcmUgKyB3YXJtIHRyb3BpY2FsIGRpcmVjdGlvbmFsIHN1blxuICAgIHRoaXMuaGVtaUxpZ2h0ID0gbmV3IFRIUkVFLkhlbWlzcGhlcmVMaWdodCgweGQyZjdmZiwgMHgyMjU0MmEsIDEuMTgpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuaGVtaUxpZ2h0KTtcblxuICAgIHRoaXMuc3VuTGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZWJiOCwgMy4xNSk7XG4gICAgdGhpcy5zdW5MaWdodC5wb3NpdGlvbi5zZXQoMjgsIDM4LCAyMik7XG4gICAgdGhpcy5zdW5MaWdodC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5tYXBTaXplLnNldCgxMDI0LCAxMDI0KTtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gICAgdGhpcy5zdW5MaWdodC5zaGFkb3cuY2FtZXJhLmZhciA9IDExMDtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC0zODtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEucmlnaHQgPSAzODtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEudG9wID0gMzg7XG4gICAgdGhpcy5zdW5MaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0zODtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN1bkxpZ2h0KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN1bkxpZ2h0LnRhcmdldCk7XG5cbiAgICAvLyBQb3N0LXByb2Nlc3NpbmcgcGlwZWxpbmVcbiAgICB0aGlzLmNvbXBvc2VyID0gbmV3IEVmZmVjdENvbXBvc2VyKHRoaXMucmVuZGVyZXIpO1xuICAgIHRoaXMuY29tcG9zZXIuYWRkUGFzcyhuZXcgUmVuZGVyUGFzcyh0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSkpO1xuICAgIHRoaXMuYmxvb21QYXNzID0gbmV3IFVucmVhbEJsb29tUGFzcyhuZXcgVEhSRUUuVmVjdG9yMih3LCBoKSwgMC4xOCwgMC40NSwgMC45Mik7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKHRoaXMuYmxvb21QYXNzKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3MobmV3IE91dHB1dFBhc3MoKSk7XG5cbiAgICB0aGlzLmVudiA9IG5ldyBDb3ZlRW52aXJvbm1lbnQodGhpcy5zY2VuZSk7XG4gICAgdGhpcy5lbnRpdGllcyA9IG5ldyBXb3JsZEVudGl0aWVzKCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5lbnRpdGllcy5ncm91cCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IE92ZXJsYXlVSSh1aVJvb3QsIHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblRvZ2dsZUxlbnM6ICgpID0+IHRoaXMudG9nZ2xlTGVucygpLFxuICAgICAgb25Ub2dnbGVKb3VybmFsOiAoKSA9PiB0aGlzLnRvZ2dsZUpvdXJuYWwoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5zb3VuZC50b2dnbGVNdXRlKCksXG4gICAgICBvbkludGVyYWN0OiAoKSA9PiB0aGlzLmhhbmRsZUludGVyYWN0KCksXG4gICAgICBvbkFuc3dlckluc3BlY3Rpb246IChhbnMpID0+IHRoaXMuYW5zd2VySW5zcGVjdGlvbihhbnMpLFxuICAgICAgb25DbG9zZUluc3BlY3Rpb246ICgpID0+IHRoaXMuY2xvc2VJbnNwZWN0aW9uKCksXG4gICAgICBvbkNsb3NlSm91cm5hbDogKCkgPT4gdGhpcy5jbG9zZUpvdXJuYWwoKSxcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5yZXNldFBsYXllclRvU3Bhd24oKTtcbiAgICB0aGlzLnVwZGF0ZUNhbWVyYVRyYW5zZm9ybSgpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oMC4wMTYpO1xuICAgIHRoaXMuY29tcG9zZXIucmVuZGVyKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuXG4gICAgdGhpcy5wcm9maWxlID0gYXdhaXQgbG9hZFByb2ZpbGUoKTtcbiAgICBhd2FpdCB0aGlzLmVudGl0aWVzLmxvYWRBbGwodGhpcy5jYW1lcmEsIHRoaXMuZW52LmNsaWZmTWVzaGVzKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRQbGF5ZXJUb1NwYXduKCk6IHZvaWQge1xuICAgIGNvbnN0IHN4ID0gLTExO1xuICAgIGNvbnN0IHN6ID0gLTQuNTtcbiAgICB0aGlzLnBsYXllclBvcy5zZXQoc3gsIGdldFRlcnJhaW5IZWlnaHQoc3gsIHN6KSArIDEuNjUsIHN6KTtcbiAgICB0aGlzLnBsYXllclZlbC5zZXQoMCwgMCwgMCk7XG4gICAgLy8gTG9vayBhY3Jvc3MgY3Jlc2NlbnQgYmVhY2gsIHR1cnF1b2lzZSBsYWdvb24sIGFuZCBnaWFudCBtdXNocm9vbSBiYWxsb29uIG9uIHRoZSByaWdodCBibHVmZlxuICAgIHRoaXMueWF3ID0gLTIuMzI7XG4gICAgdGhpcy5waXRjaCA9IC0wLjAyO1xuICAgIHRoaXMudW5kZXJ3YXRlciA9IGZhbHNlO1xuICAgIHRoaXMub25Hcm91bmQgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5jcmFiU3RlYWxzID0gMDtcbiAgICB0aGlzLmVsYXBzZWRTZWNvbmRzID0gMDtcbiAgICB0aGlzLnJhaW5BY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnJhaW5Db3VudGRvd24gPSAyNDtcbiAgICB0aGlzLnJhaW5GYWN0b3IgPSAwO1xuICAgIHRoaXMubGVuc0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuam91cm5hbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmluc3BlY3RpbmdTcGVjID0gbnVsbDtcbiAgICB0aGlzLmJhbGxvb25MaWZ0b2ZmVGltZXIgPSAtMTtcbiAgICB0aGlzLnVubG9ja2VkSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5lbnRpdGllcy5yZXNldEFsbFNwZWNpbWVucygpO1xuICAgIHRoaXMucmVzZXRQbGF5ZXJUb1NwYXduKCk7XG4gICAgdGhpcy5zb3VuZC5zZXRab25lKCdzdW5ueScpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KCdXZWxjb21lIHRvIHRoZSBjb3ZlISBXYWxrIGludG8gdGhlIHR1cnF1b2lzZSBsYWdvb24gdG8gc25vcmtlbCBmb3IgNCBNeWNvcmFsLicsICdpbmZvJywgNC41KTtcbiAgICB0aGlzLnN5bmNUb3VjaENvbnRyb2xzKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTGVucygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmluc3BlY3RpbmdTcGVjIHx8IHRoaXMuam91cm5hbE9wZW4pIHJldHVybjtcbiAgICB0aGlzLmxlbnNBY3RpdmUgPSAhdGhpcy5sZW5zQWN0aXZlO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgnbGVucycpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUpvdXJuYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pbnNwZWN0aW5nU3BlYykgcmV0dXJuO1xuICAgIHRoaXMuam91cm5hbE9wZW4gPSAhdGhpcy5qb3VybmFsT3BlbjtcbiAgICBpZiAodGhpcy5qb3VybmFsT3BlbiAmJiBkb2N1bWVudC5wb2ludGVyTG9ja0VsZW1lbnQpIHtcbiAgICAgIGRvY3VtZW50LmV4aXRQb2ludGVyTG9jaz8uKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1RvdWNoQ29udHJvbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VKb3VybmFsKCk6IHZvaWQge1xuICAgIHRoaXMuam91cm5hbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLnN5bmNUb3VjaENvbnRyb2xzKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlSW5zcGVjdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLmluc3BlY3RpbmdTcGVjID0gbnVsbDtcbiAgICB0aGlzLnN5bmNUb3VjaENvbnRyb2xzKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUludGVyYWN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuam91cm5hbE9wZW4gfHwgdGhpcy5pbnNwZWN0aW5nU3BlYyB8fCB0aGlzLmJhbGxvb25MaWZ0b2ZmVGltZXIgPj0gMCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoIXRoaXMubmVhcmVzdFRhcmdldCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMubmVhcmVzdFRhcmdldC50eXBlID09PSAnZHJ1bScpIHtcbiAgICAgIHRoaXMudG9nZ2xlUmFpbih0cnVlKTtcbiAgICAgIHRoaXMuc291bmQucGxheVNmeCgnY2hpbWUnKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdSYWluIERydW0gc3RydWNrISBUcm9waWNhbCByYWluIGNsb3VkcyBnYXRoZXIgb3ZlciB0aGUganVuZ2xlIScsICdpbmZvJywgMy41KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5uZWFyZXN0VGFyZ2V0LnR5cGUgPT09ICdiYWxsb29uJykge1xuICAgICAgaWYgKHRoaXMuaXNCYWxsb29uVW5sb2NrZWQoKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJCYWxsb29uTGlmdG9mZigpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgYEJhbGxvb24gbG9ja2VkISBDb2xsZWN0ICR7dGhpcy5nZXRNeWNvcmFsQ291bnQoKX0vNCBNeWNvcmFsICYgJHt0aGlzLmdldFNwb3JlQ291bnQoKX0vJHtTUE9SRVNfUkVRVUlSRURfVE9fRVNDQVBFfSBTcG9yZXMgZmlyc3QuYCxcbiAgICAgICAgICAnaW5mbycsXG4gICAgICAgICAgMy4yXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubmVhcmVzdFRhcmdldC50eXBlID09PSAnc3BlY2ltZW4nKSB7XG4gICAgICBjb25zdCBzcGVjID0gdGhpcy5uZWFyZXN0VGFyZ2V0LnNwZWM7XG4gICAgICBpZiAoc3BlYy5kZWYucmVxdWlyZXNSYWluICYmICF0aGlzLnJhaW5BY3RpdmUpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgJ1RoaXMgc3BvcmUgaXMgZG9ybWFudCBpbiBkcnkgc3VuISBXYWl0IGZvciBhIHRyb3BpY2FsIHJhaW4gc2hvd2VyIG9yIHN0cmlrZSB0aGUgQmVhY2ggUmFpbiBEcnVtLicsXG4gICAgICAgICAgJ2luZm8nLFxuICAgICAgICAgIDMuOFxuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLm9wZW5JbnNwZWN0aW9uKHNwZWMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb3Blbkluc3BlY3Rpb24oc3BlYzogU3BlY2ltZW5WaXN1YWwpOiB2b2lkIHtcbiAgICB0aGlzLmluc3BlY3RpbmdTcGVjID0gc3BlYztcbiAgICB0aGlzLmxlbnNBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgnbGVucycpO1xuICAgIGlmIChkb2N1bWVudC5wb2ludGVyTG9ja0VsZW1lbnQpIHtcbiAgICAgIGRvY3VtZW50LmV4aXRQb2ludGVyTG9jaz8uKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1RvdWNoQ29udHJvbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBhbnN3ZXJJbnNwZWN0aW9uKGFuc3dlcjogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLmluc3BlY3RpbmdTcGVjKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgc3BlYyA9IHRoaXMuaW5zcGVjdGluZ1NwZWM7XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gYW5zd2VyID09PSBzcGVjLmRlZi5uYW1lO1xuICAgIHRoaXMuaW5zcGVjdGluZ1NwZWMgPSBudWxsO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgc3BlYy5jb2xsZWN0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy51bmxvY2tlZElkcy5hZGQoc3BlYy5kZWYuaWQpO1xuICAgICAgdGhpcy5zY29yZSArPSBzcGVjLmRlZi5raW5kID09PSAnbXljb3JhbCcgPyAxNTAgOiAxMjA7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ2NoaW1lJyk7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHRoaXMuc291bmQucGxheVNmeCgnc3RpY2tlcicpLCAyNDApO1xuICAgICAgdGhpcy51aS5tYXJrTmV3U3RpY2tlcihzcGVjLmRlZi5pZCk7XG5cbiAgICAgIGNvbnN0IG1Db3VudCA9IHRoaXMuZ2V0TXljb3JhbENvdW50KCk7XG4gICAgICBjb25zdCBzQ291bnQgPSB0aGlzLmdldFNwb3JlQ291bnQoKTtcbiAgICAgIGlmIChzcGVjLmRlZi5raW5kID09PSAnbXljb3JhbCcgJiYgbUNvdW50ID09PSA0ICYmIHNDb3VudCA8IFNQT1JFU19SRVFVSVJFRF9UT19FU0NBUEUpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgYExvZ2dlZCAke3NwZWMuZGVmLm5hbWV9ISBQaGFzZSAxIGNvbXBsZXRlIFx1MjAxNCB0cmVrIHVwIHRoZSBiZWFjaCBpbnRvIHRoZSBqdW5nbGUgZm9yIEZ1bmdhbCBTcG9yZXMhYCxcbiAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICAgNC44XG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuaXNCYWxsb29uVW5sb2NrZWQoKSAmJiB0aGlzLmdldFBoYXNlKCkgPT09IDMpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICAgYExvZ2dlZCAke3NwZWMuZGVmLm5hbWV9ISBHaWFudCBNdXNocm9vbSBCYWxsb29uIHVubG9ja2VkIG9uIHRoZSBjbGlmZnNpZGUgbGF1bmNoIHBhZCFgLFxuICAgICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgICA1LjBcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAgIGBDb3JyZWN0ISAke3NwZWMuZGVmLm5hbWV9IHN0aWNrZXIgYWRkZWQgdG8geW91ciBGaWVsZCBKb3VybmFsICgrJHtzcGVjLmRlZi5raW5kID09PSAnbXljb3JhbCcgPyAxNTAgOiAxMjB9IHB0cykuYCxcbiAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICAgMy40XG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIC8vIFBlcnNpc3QgdW5sb2NrZWQgc3RpY2tlciBzZXRcbiAgICAgIGNvbnN0IG1lcmdlZCA9IEFycmF5LmZyb20obmV3IFNldChbLi4udGhpcy5wcm9maWxlLnVubG9ja2VkU3RpY2tlcnMsIC4uLnRoaXMudW5sb2NrZWRJZHNdKSk7XG4gICAgICB0aGlzLnByb2ZpbGUudW5sb2NrZWRTdGlja2VycyA9IG1lcmdlZDtcbiAgICAgIHRoaXMucHJvZmlsZS5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnByb2ZpbGUuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgIHZvaWQgc2F2ZVByb2ZpbGUodGhpcy5wcm9maWxlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jcmFiU3RlYWxzICs9IDE7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy5zY29yZSAtIDIwKTtcbiAgICAgIHRoaXMuc291bmQucGxheVNmeCgnY3JhYicpO1xuICAgICAgdGhpcy5lbnRpdGllcy50cmlnZ2VyQ3JhYlN0ZWFsKHNwZWMpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgIGBTbmlwLXNuYXAhIE5vdCBxdWl0ZSBcIiR7YW5zd2VyfVwiIFx1MjAxNCBhIHBsYXlmdWwgcmVlZiBjcmFiIHN3aXBlZCB0aGF0IHNwZWNpbWVuIHRvIGEgbmVhcmJ5IHNwb3QhYCxcbiAgICAgICAgJ2NyYWInLFxuICAgICAgICA0LjJcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVG91Y2hDb250cm9scygpO1xuICAgIHJldHVybiBpc0NvcnJlY3Q7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJCYWxsb29uTGlmdG9mZigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iYWxsb29uTGlmdG9mZlRpbWVyID49IDApIHJldHVybjtcbiAgICB0aGlzLmJhbGxvb25MaWZ0b2ZmVGltZXIgPSAwO1xuICAgIHRoaXMuc291bmQucGxheVNmeCgnYmFsbG9vbicpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KCdCdXJuZXIgbGl0ISBSaXNpbmcgaW50byB0aGUgYXJjaGlwZWxhZ2ljIHNraWVzIGFib2FyZCB0aGUgTXVzaHJvb20gQmFsbG9vbiEnLCAnc3VjY2VzcycsIDQuNSk7XG4gICAgaWYgKGRvY3VtZW50LnBvaW50ZXJMb2NrRWxlbWVudCkge1xuICAgICAgZG9jdW1lbnQuZXhpdFBvaW50ZXJMb2NrPy4oKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVG91Y2hDb250cm9scygpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZVJhaW4oZm9yY2VPbj86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0ID0gZm9yY2VPbiAhPT0gdW5kZWZpbmVkID8gZm9yY2VPbiA6ICF0aGlzLnJhaW5BY3RpdmU7XG4gICAgdGhpcy5yYWluQWN0aXZlID0gbmV4dDtcbiAgICB0aGlzLnJhaW5Db3VudGRvd24gPSBuZXh0ID8gUkFJTl9EVVJBVElPTiA6IERSWV9EVVJBVElPTjtcbiAgICBpZiAoIXRoaXMudW5kZXJ3YXRlcikge1xuICAgICAgdGhpcy5zb3VuZC5zZXRab25lKHRoaXMucmFpbkFjdGl2ZSA/ICdyYWluJyA6ICdzdW5ueScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0TXljb3JhbENvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZW50aXRpZXMuc3BlY2ltZW5zLmZpbHRlcigocykgPT4gcy5kZWYua2luZCA9PT0gJ215Y29yYWwnICYmIHMuY29sbGVjdGVkKS5sZW5ndGg7XG4gIH1cblxuICBwcml2YXRlIGdldFNwb3JlQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5lbnRpdGllcy5zcGVjaW1lbnMuZmlsdGVyKChzKSA9PiBzLmRlZi5raW5kID09PSAnc3BvcmUnICYmIHMuY29sbGVjdGVkKS5sZW5ndGg7XG4gIH1cblxuICBwcml2YXRlIGlzQmFsbG9vblVubG9ja2VkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmdldE15Y29yYWxDb3VudCgpID49IDQgJiYgdGhpcy5nZXRTcG9yZUNvdW50KCkgPj0gU1BPUkVTX1JFUVVJUkVEX1RPX0VTQ0FQRTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGhhc2UoKTogMSB8IDIgfCAzIHtcbiAgICBpZiAodGhpcy5nZXRNeWNvcmFsQ291bnQoKSA8IDQpIHJldHVybiAxO1xuICAgIGlmICghdGhpcy5pc0JhbGxvb25VbmxvY2tlZCgpKSByZXR1cm4gMjtcbiAgICByZXR1cm4gMztcbiAgfVxuXG4gIHByaXZhdGUgc3luY1RvdWNoQ29udHJvbHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5qb3VybmFsT3BlbiB8fCB0aGlzLmluc3BlY3RpbmdTcGVjIHx8IHRoaXMuYmFsbG9vbkxpZnRvZmZUaW1lciA+PSAwKSB7XG4gICAgICBzZXRUb3VjaENvbnRyb2xzKG51bGwpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzZXRUb3VjaENvbnRyb2xzKHtcbiAgICAgIGRwYWQ6ICd3YXNkJyxcbiAgICAgIGE6IHsgbGFiZWw6ICdVcCcsIGtleTogJ1NwYWNlJyB9LFxuICAgICAgYjogeyBsYWJlbDogJ0luc3BlY3QnLCBrZXk6ICdLZXlFJyB9LFxuICAgICAgeDogeyBsYWJlbDogJ0xlbnMnLCBrZXk6ICdLZXlGJyB9LFxuICAgICAgeTogeyBsYWJlbDogJ0pvdXJuYWwnLCBrZXk6ICdLZXlKJyB9LFxuICAgICAgbG9vazogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHtcbiAgICAgICAgdGhpcy55YXcgLT0gZHggKiAwLjAwNDtcbiAgICAgICAgdGhpcy5waXRjaCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLnBpdGNoIC0gZHkgKiAwLjAwNCwgLTEuMzUsIDEuMzUpO1xuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5rZXlzLmFkZChlLmNvZGUpO1xuXG4gICAgICBpZiAoZS5jb2RlID09PSAnS2V5RicgJiYgIWUucmVwZWF0KSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTGVucygpO1xuICAgICAgfSBlbHNlIGlmICgoZS5jb2RlID09PSAnS2V5SicgfHwgZS5jb2RlID09PSAnVGFiJykgJiYgIWUucmVwZWF0KSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy50b2dnbGVKb3VybmFsKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUUnICYmICFlLnJlcGVhdCkge1xuICAgICAgICB0aGlzLmhhbmRsZUludGVyYWN0KCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMuaW5zcGVjdGluZ1NwZWMpIHRoaXMuY2xvc2VJbnNwZWN0aW9uKCk7XG4gICAgICAgIGVsc2UgaWYgKHRoaXMuam91cm5hbE9wZW4pIHRoaXMuY2xvc2VKb3VybmFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgdGhpcy5rZXlzLmRlbGV0ZShlLmNvZGUpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxvY2tjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJMb2NrZWQgPSBkb2N1bWVudC5wb2ludGVyTG9ja0VsZW1lbnQgPT09IHRoaXMuY2FudmFzO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignbW91c2Vkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuam91cm5hbE9wZW4gfHwgdGhpcy5pbnNwZWN0aW5nU3BlYykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5idXR0b24gPT09IDIpIHtcbiAgICAgICAgdGhpcy50b2dnbGVMZW5zKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGUuYnV0dG9uID09PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLm5lYXJlc3RUYXJnZXQgJiYgdGhpcy5wb2ludGVyTG9ja2VkKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVJbnRlcmFjdCgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdMb29rID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5sYXN0UG9pbnRlclggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMubGFzdFBvaW50ZXJZID0gZS5jbGllbnRZO1xuICAgICAgICBpZiAoIXRoaXMucG9pbnRlckxvY2tlZCAmJiB0aGlzLmNhbnZhcy5yZXF1ZXN0UG9pbnRlckxvY2spIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdGhpcy5jYW52YXMucmVxdWVzdFBvaW50ZXJMb2NrKCk7XG4gICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAvLyBEcmFnIGxvb2sgZmFsbGJhY2sgcmVtYWlucyBhY3RpdmVcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ2NvbnRleHRtZW51JywgKGUpID0+IGUucHJldmVudERlZmF1bHQoKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignbW91c2V1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0xvb2sgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdtb3VzZW1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5qb3VybmFsT3BlbiB8fCB0aGlzLmluc3BlY3RpbmdTcGVjKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5wb2ludGVyTG9ja2VkKSB7XG4gICAgICAgIHRoaXMueWF3IC09IGUubW92ZW1lbnRYICogMC4wMDI0O1xuICAgICAgICB0aGlzLnBpdGNoID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMucGl0Y2ggLSBlLm1vdmVtZW50WSAqIDAuMDAyNCwgLTEuMzUsIDEuMzUpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmlzRHJhZ2dpbmdMb29rKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gZS5jbGllbnRYIC0gdGhpcy5sYXN0UG9pbnRlclg7XG4gICAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5sYXN0UG9pbnRlclk7XG4gICAgICAgIHRoaXMubGFzdFBvaW50ZXJYID0gZS5jbGllbnRYO1xuICAgICAgICB0aGlzLmxhc3RQb2ludGVyWSA9IGUuY2xpZW50WTtcbiAgICAgICAgdGhpcy55YXcgLT0gZHggKiAwLjAwNDI7XG4gICAgICAgIHRoaXMucGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5waXRjaCAtIGR5ICogMC4wMDQyLCAtMS4zNSwgMS4zNSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50O1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIHBhcmVudD8uY2xpZW50V2lkdGggfHwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIHBhcmVudD8uY2xpZW50SGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gICAgdGhpcy5jb21wb3Nlci5zZXRTaXplKHcsIGgpO1xuICAgIHRoaXMuYmxvb21QYXNzLnNldFNpemUodywgaCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB7IG1vdmVYOiBudW1iZXI7IG1vdmVaOiBudW1iZXI7IHZlcnRpY2FsOiBudW1iZXIgfSB7XG4gICAgbGV0IG1vdmVYID0gMDtcbiAgICBsZXQgbW92ZVogPSAwO1xuICAgIGxldCB2ZXJ0aWNhbCA9IDA7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpIHx8IFtdO1xuICAgICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICAgIGlmICghcGFkKSByZXR1cm4geyBtb3ZlWCwgbW92ZVosIHZlcnRpY2FsIH07XG4gICAgICBjb25zdCBkZWFkID0gMC4xNjtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSB8fCAwKSA+IGRlYWQpIG1vdmVYID0gcGFkLmF4ZXNbMF07XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMV0gfHwgMCkgPiBkZWFkKSBtb3ZlWiA9IC1wYWQuYXhlc1sxXTtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1syXSB8fCAwKSA+IGRlYWQpIHRoaXMueWF3IC09IHBhZC5heGVzWzJdICogZHQgKiAyLjI7XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbM10gfHwgMCkgPiBkZWFkKSB7XG4gICAgICAgIHRoaXMucGl0Y2ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5waXRjaCAtIHBhZC5heGVzWzNdICogZHQgKiAxLjgsIC0xLjM1LCAxLjM1KTtcbiAgICAgIH1cbiAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkgdmVydGljYWwgKz0gMTtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZCkgdmVydGljYWwgLT0gMTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBnYW1lcGFkIHBlcm1pc3Npb25zIGluIGhlYWRsZXNzIGNvbnRleHRzXG4gICAgfVxuICAgIHJldHVybiB7IG1vdmVYLCBtb3ZlWiwgdmVydGljYWwgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcbiAgICB0aGlzLmVudGl0aWVzLmxlbnNWaWV3TW9kZWwudmlzaWJsZSA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5iYWxsb29uTGlmdG9mZlRpbWVyIDwgMDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIHNjZW5pYyBvcmJpdCBvbiB0aXRsZSBzY3JlZW4gZnJhbWluZyBsYWdvb24gKyBtdXNocm9vbSBiYWxsb29uXG4gICAgICBjb25zdCBvcmJpdEEgPSBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMC4yMikgKiAxLjU7XG4gICAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoLTEyICsgTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDAuMTgpICogMS40LCA0LjIsIC01LjApO1xuICAgICAgdGhpcy5jYW1lcmEubG9va0F0KDggKyBvcmJpdEEsIDMuMiwgMTApO1xuICAgICAgdGhpcy5lbnYudXBkYXRlKHRoaXMuYW5pbVRpbWUsIGR0LCB0aGlzLmNhbWVyYS5wb3NpdGlvbi54LCB0aGlzLmNhbWVyYS5wb3NpdGlvbi56LCAwKTtcbiAgICAgIHRoaXMuZW50aXRpZXMudXBkYXRlKHRoaXMuYW5pbVRpbWUsIGR0LCAwLCBmYWxzZSwgMSwgMCk7XG4gICAgICB0aGlzLnVpLnN5bmModGhpcy5nZXRTbmFwc2hvdCgpLCB0aGlzLnVubG9ja2VkSWRzLCBudWxsLCBudWxsLCAnJywgdGhpcy5zb3VuZC5pc011dGVkKCksIGR0LCB0aGlzLmFuaW1UaW1lKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuZW52LnVwZGF0ZSh0aGlzLmFuaW1UaW1lLCBkdCwgdGhpcy5wbGF5ZXJQb3MueCwgdGhpcy5wbGF5ZXJQb3MueiwgdGhpcy5yYWluRmFjdG9yKTtcbiAgICAgIHRoaXMuZW50aXRpZXMudXBkYXRlKHRoaXMuYW5pbVRpbWUsIGR0LCB0aGlzLnJhaW5GYWN0b3IsIGZhbHNlLCAzLCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyA/IDEgOiAwKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBjb25zdCBiUG9zID0gdGhpcy5lbnRpdGllcy5iYWxsb29uR3JvdXAucG9zaXRpb247XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldChiUG9zLnggLSAxMywgYlBvcy55ICsgNC4wLCBiUG9zLnogKyAxMyk7XG4gICAgICAgIHRoaXMuY2FtZXJhLmxvb2tBdChiUG9zLngsIGJQb3MueSArIDUuNSwgYlBvcy56KTtcbiAgICAgIH1cbiAgICAgIHRoaXMudWkuc3luYyh0aGlzLmdldFNuYXBzaG90KCksIHRoaXMudW5sb2NrZWRJZHMsIG51bGwsIG51bGwsICcnLCB0aGlzLnNvdW5kLmlzTXV0ZWQoKSwgZHQsIHRoaXMuYW5pbVRpbWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBnYW1lcGxheVxuICAgIHRoaXMuZWxhcHNlZFNlY29uZHMgKz0gZHQ7XG5cbiAgICAvLyBSYWluIHdlYXRoZXIgY3ljbGVcbiAgICB0aGlzLnJhaW5Db3VudGRvd24gLT0gZHQ7XG4gICAgaWYgKHRoaXMucmFpbkNvdW50ZG93biA8PSAwKSB7XG4gICAgICB0aGlzLnRvZ2dsZVJhaW4oIXRoaXMucmFpbkFjdGl2ZSk7XG4gICAgfVxuICAgIGNvbnN0IHRhcmdldFJhaW4gPSB0aGlzLnJhaW5BY3RpdmUgPyAxIDogMDtcbiAgICB0aGlzLnJhaW5GYWN0b3IgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLnJhaW5GYWN0b3IsIHRhcmdldFJhaW4sIE1hdGgubWluKDEsIGR0ICogMS44KSk7XG5cbiAgICAvLyBCYWxsb29uIGxpZnRvZmYgZXNjYXBlIHNlcXVlbmNlXG4gICAgaWYgKHRoaXMuYmFsbG9vbkxpZnRvZmZUaW1lciA+PSAwKSB7XG4gICAgICB0aGlzLmJhbGxvb25MaWZ0b2ZmVGltZXIgKz0gZHQ7XG4gICAgICBjb25zdCBsaWZ0VCA9IE1hdGgubWluKDEsIHRoaXMuYmFsbG9vbkxpZnRvZmZUaW1lciAvIDQuMik7XG4gICAgICB0aGlzLmVudi51cGRhdGUodGhpcy5hbmltVGltZSwgZHQsIHRoaXMucGxheWVyUG9zLngsIHRoaXMucGxheWVyUG9zLnosIHRoaXMucmFpbkZhY3Rvcik7XG4gICAgICB0aGlzLmVudGl0aWVzLnVwZGF0ZSh0aGlzLmFuaW1UaW1lLCBkdCwgdGhpcy5yYWluRmFjdG9yLCBmYWxzZSwgMywgbGlmdFQpO1xuICAgICAgY29uc3QgYlBvcyA9IHRoaXMuZW50aXRpZXMuYmFsbG9vbkdyb3VwLnBvc2l0aW9uO1xuICAgICAgdGhpcy5wbGF5ZXJQb3Muc2V0KGJQb3MueCwgYlBvcy55ICsgMS41LCBiUG9zLnopO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KGJQb3MueCAtIDEzLCBiUG9zLnkgKyA0LjAsIGJQb3MueiArIDEzKTtcbiAgICAgIHRoaXMuY2FtZXJhLmxvb2tBdChiUG9zLngsIGJQb3MueSArIDUuNSwgYlBvcy56KTtcblxuICAgICAgaWYgKGxpZnRUID49IDEpIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnByb2ZpbGUuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5wcm9maWxlLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICAgIGlmICh0aGlzLnByb2ZpbGUuYmVzdFRpbWVTZWNvbmRzID09PSBudWxsIHx8IHRoaXMuZWxhcHNlZFNlY29uZHMgPCB0aGlzLnByb2ZpbGUuYmVzdFRpbWVTZWNvbmRzKSB7XG4gICAgICAgICAgdGhpcy5wcm9maWxlLmJlc3RUaW1lU2Vjb25kcyA9IE1hdGgucm91bmQodGhpcy5lbGFwc2VkU2Vjb25kcyk7XG4gICAgICAgIH1cbiAgICAgICAgdm9pZCBzYXZlUHJvZmlsZSh0aGlzLnByb2ZpbGUpO1xuICAgICAgfVxuICAgICAgdGhpcy51aS5zeW5jKHRoaXMuZ2V0U25hcHNob3QoKSwgdGhpcy51bmxvY2tlZElkcywgbnVsbCwgbnVsbCwgJycsIHRoaXMuc291bmQuaXNNdXRlZCgpLCBkdCwgdGhpcy5hbmltVGltZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGxheWVyIG1vdmVtZW50IChvbmx5IHdoZW4gbW9kYWwgY2xvc2VkKVxuICAgIGlmICghdGhpcy5qb3VybmFsT3BlbiAmJiAhdGhpcy5pbnNwZWN0aW5nU3BlYykge1xuICAgICAgdGhpcy51cGRhdGVQbGF5ZXJNb3ZlbWVudChkdCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHdhdGVyL3VuZGVyd2F0ZXIgYW1iaWFuY2UgJiBkeW5hbWljIGZvZ1xuICAgIGNvbnN0IHdhc1VuZGVyd2F0ZXIgPSB0aGlzLnVuZGVyd2F0ZXI7XG4gICAgdGhpcy51bmRlcndhdGVyID0gdGhpcy5wbGF5ZXJQb3MueSA8IFdBVEVSX0xFVkVMIC0gMC4wNTtcbiAgICBpZiAodGhpcy51bmRlcndhdGVyICE9PSB3YXNVbmRlcndhdGVyKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZngoJ3NwbGFzaCcpO1xuICAgICAgdGhpcy5zb3VuZC5zZXRab25lKHRoaXMudW5kZXJ3YXRlciA/ICd1bmRlcndhdGVyJyA6IHRoaXMucmFpbkFjdGl2ZSA/ICdyYWluJyA6ICdzdW5ueScpO1xuICAgIH1cblxuICAgIC8vIFNtb290aCBjYW1lcmEgRk9WIHpvb20gd2hlbiBNYWduaWZ5aW5nIExlbnMgaXMgcmFpc2VkXG4gICAgY29uc3QgdGFyZ2V0Rm92ID0gdGhpcy5sZW5zQWN0aXZlID8gNTQgOiA3MDtcbiAgICBpZiAoTWF0aC5hYnModGhpcy5jYW1lcmEuZm92IC0gdGFyZ2V0Rm92KSA+IDAuMDUpIHtcbiAgICAgIHRoaXMuY2FtZXJhLmZvdiA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMuY2FtZXJhLmZvdiwgdGFyZ2V0Rm92LCBNYXRoLm1pbigxLCBkdCAqIDEwKSk7XG4gICAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBsaWdodGluZyAmIGZvZyBmb3Igc3VubnkgLyByYWluIC8gdW5kZXJ3YXRlclxuICAgIGNvbnN0IHN1bm55Rm9nID0gbmV3IFRIUkVFLkNvbG9yKDB4M2ZhMGU4KTtcbiAgICBjb25zdCByYWluRm9nID0gbmV3IFRIUkVFLkNvbG9yKDB4NWY4NTk0KTtcbiAgICBjb25zdCB1d0ZvZyA9IG5ldyBUSFJFRS5Db2xvcigweDBiNzM4Nyk7XG4gICAgaWYgKHRoaXMudW5kZXJ3YXRlcikge1xuICAgICAgdGhpcy5mb2cuY29sb3IubGVycCh1d0ZvZywgTWF0aC5taW4oMSwgZHQgKiA4KSk7XG4gICAgICB0aGlzLmZvZy5kZW5zaXR5ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5mb2cuZGVuc2l0eSwgMC4wNDIsIE1hdGgubWluKDEsIGR0ICogNikpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBhaXJGb2cgPSBzdW5ueUZvZy5jbG9uZSgpLmxlcnAocmFpbkZvZywgdGhpcy5yYWluRmFjdG9yKTtcbiAgICAgIHRoaXMuZm9nLmNvbG9yLmxlcnAoYWlyRm9nLCBNYXRoLm1pbigxLCBkdCAqIDQpKTtcbiAgICAgIHRoaXMuZm9nLmRlbnNpdHkgPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLmZvZy5kZW5zaXR5LCAwLjAwMTYgKyB0aGlzLnJhaW5GYWN0b3IgKiAwLjAxNDYsIE1hdGgubWluKDEsIGR0ICogNCkpO1xuICAgIH1cbiAgICB0aGlzLnN1bkxpZ2h0LmludGVuc2l0eSA9IDMuMTUgLSB0aGlzLnJhaW5GYWN0b3IgKiAxLjM1O1xuXG4gICAgdGhpcy51bmRlcndhdGVyRWw/LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMudW5kZXJ3YXRlcik7XG4gICAgdGhpcy5yYWluRWw/LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMucmFpbkFjdGl2ZSAmJiAhdGhpcy51bmRlcndhdGVyKTtcbiAgICB0aGlzLmxlbnNFbD8uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy5sZW5zQWN0aXZlKTtcblxuICAgIC8vIE1vdmUgc2hhZG93IHRhcmdldCBuZWFyIHBsYXllclxuICAgIHRoaXMuc3VuTGlnaHQucG9zaXRpb24uc2V0KHRoaXMucGxheWVyUG9zLnggKyAyNCwgMzgsIHRoaXMucGxheWVyUG9zLnogKyAxOCk7XG4gICAgdGhpcy5zdW5MaWdodC50YXJnZXQucG9zaXRpb24uc2V0KHRoaXMucGxheWVyUG9zLngsIDAsIHRoaXMucGxheWVyUG9zLnopO1xuXG4gICAgdGhpcy51cGRhdGVDYW1lcmFUcmFuc2Zvcm0oKTtcbiAgICB0aGlzLmVudi51cGRhdGUodGhpcy5hbmltVGltZSwgZHQsIHRoaXMucGxheWVyUG9zLngsIHRoaXMucGxheWVyUG9zLnosIHRoaXMucmFpbkZhY3Rvcik7XG4gICAgdGhpcy5lbnRpdGllcy51cGRhdGUodGhpcy5hbmltVGltZSwgZHQsIHRoaXMucmFpbkZhY3RvciwgdGhpcy5sZW5zQWN0aXZlLCB0aGlzLmdldFBoYXNlKCksIDApO1xuICAgIHRoaXMuZmluZE5lYXJlc3RJbnRlcmFjdGFibGUoKTtcblxuICAgIGNvbnN0IHByb21wdEluZm8gPSB0aGlzLmdldFByb21wdEluZm8oKTtcbiAgICBjb25zdCBjb21wYXNzID0gdGhpcy5nZXRDb21wYXNzVGV4dCgpO1xuXG4gICAgdGhpcy51aS5zeW5jKFxuICAgICAgdGhpcy5nZXRTbmFwc2hvdCgpLFxuICAgICAgdGhpcy51bmxvY2tlZElkcyxcbiAgICAgIHRoaXMuaW5zcGVjdGluZ1NwZWMsXG4gICAgICBwcm9tcHRJbmZvLFxuICAgICAgY29tcGFzcyxcbiAgICAgIHRoaXMuc291bmQuaXNNdXRlZCgpLFxuICAgICAgZHQsXG4gICAgICB0aGlzLmFuaW1UaW1lXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGxheWVyTW92ZW1lbnQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGdwID0gdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgbGV0IGZ3ZElucHV0ID0gZ3AubW92ZVo7XG4gICAgbGV0IHN0cmFmZUlucHV0ID0gZ3AubW92ZVg7XG4gICAgbGV0IHZlcnRJbnB1dCA9IGdwLnZlcnRpY2FsO1xuXG4gICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleVcnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd1VwJykpIGZ3ZElucHV0ICs9IDE7XG4gICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleVMnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0Rvd24nKSkgZndkSW5wdXQgLT0gMTtcbiAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5RCcpIHx8IHRoaXMua2V5cy5oYXMoJ0Fycm93UmlnaHQnKSkgc3RyYWZlSW5wdXQgKz0gMTtcbiAgICBpZiAodGhpcy5rZXlzLmhhcygnS2V5QScpIHx8IHRoaXMua2V5cy5oYXMoJ0Fycm93TGVmdCcpKSBzdHJhZmVJbnB1dCAtPSAxO1xuICAgIGlmICh0aGlzLmtleXMuaGFzKCdTcGFjZScpKSB2ZXJ0SW5wdXQgKz0gMTtcbiAgICBpZiAodGhpcy5rZXlzLmhhcygnU2hpZnRMZWZ0JykgfHwgdGhpcy5rZXlzLmhhcygnU2hpZnRSaWdodCcpIHx8IHRoaXMua2V5cy5oYXMoJ0tleUMnKSkgdmVydElucHV0IC09IDE7XG5cbiAgICBjb25zdCBmb3J3YXJkID0gbmV3IFRIUkVFLlZlY3RvcjMoLU1hdGguc2luKHRoaXMueWF3KSwgMCwgLU1hdGguY29zKHRoaXMueWF3KSk7XG4gICAgY29uc3QgcmlnaHQgPSBuZXcgVEhSRUUuVmVjdG9yMyhNYXRoLmNvcyh0aGlzLnlhdyksIDAsIC1NYXRoLnNpbih0aGlzLnlhdykpO1xuICAgIGNvbnN0IG1vdmVEaXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpXG4gICAgICAuYWRkU2NhbGVkVmVjdG9yKGZvcndhcmQsIGZ3ZElucHV0KVxuICAgICAgLmFkZFNjYWxlZFZlY3RvcihyaWdodCwgc3RyYWZlSW5wdXQpO1xuICAgIGlmIChtb3ZlRGlyLmxlbmd0aFNxKCkgPiAxKSBtb3ZlRGlyLm5vcm1hbGl6ZSgpO1xuXG4gICAgY29uc3QgZmxvb3JZID0gZ2V0VGVycmFpbkhlaWdodCh0aGlzLnBsYXllclBvcy54LCB0aGlzLnBsYXllclBvcy56KTtcbiAgICBjb25zdCBpbldhdGVyWm9uZSA9IGZsb29yWSA8IFdBVEVSX0xFVkVMIC0gMC4xNTtcblxuICAgIGlmIChpbldhdGVyWm9uZSAmJiB0aGlzLnBsYXllclBvcy55IDwgV0FURVJfTEVWRUwgKyAwLjg1KSB7XG4gICAgICAvLyBTbm9ya2VsaW5nIHN3aW0gbW92ZW1lbnQgKGFsbG93cyBkaXZpbmcgJiBzdXJmYWNpbmcgc21vb3RobHkhKVxuICAgICAgY29uc3Qgc3dpbVNwZWVkID0gNy40O1xuICAgICAgdGhpcy5wbGF5ZXJWZWwueCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMucGxheWVyVmVsLngsIG1vdmVEaXIueCAqIHN3aW1TcGVlZCwgTWF0aC5taW4oMSwgZHQgKiA4KSk7XG4gICAgICB0aGlzLnBsYXllclZlbC56ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5wbGF5ZXJWZWwueiwgbW92ZURpci56ICogc3dpbVNwZWVkLCBNYXRoLm1pbigxLCBkdCAqIDgpKTtcblxuICAgICAgY29uc3QgbG9va1N3aW1ZID0gTWF0aC5zaW4odGhpcy5waXRjaCkgKiBmd2RJbnB1dCAqIDQuNTtcbiAgICAgIGNvbnN0IHRhcmdldFZ5ID0gdmVydElucHV0ICogNC44ICsgbG9va1N3aW1ZO1xuICAgICAgdGhpcy5wbGF5ZXJWZWwueSA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKHRoaXMucGxheWVyVmVsLnksIHRhcmdldFZ5LCBNYXRoLm1pbigxLCBkdCAqIDYpKTtcbiAgICAgIHRoaXMucGxheWVyUG9zLmFkZFNjYWxlZFZlY3Rvcih0aGlzLnBsYXllclZlbCwgZHQpO1xuXG4gICAgICAvLyBDbGFtcCBiZXR3ZWVuIHNlYWJlZCBhbmQgc3VyZmFjZSBzbm9ya2VsIGNlaWxpbmdcbiAgICAgIHRoaXMucGxheWVyUG9zLnkgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAodGhpcy5wbGF5ZXJQb3MueSwgZmxvb3JZICsgMC42NSwgV0FURVJfTEVWRUwgKyAwLjYpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDcmlzcCBsYW5kIHdhbGtpbmcgKyBqdW1wXG4gICAgICBjb25zdCB3YWxrU3BlZWQgPSA4LjQ7XG4gICAgICB0aGlzLnBsYXllclZlbC54ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5wbGF5ZXJWZWwueCwgbW92ZURpci54ICogd2Fsa1NwZWVkLCBNYXRoLm1pbigxLCBkdCAqIDEyKSk7XG4gICAgICB0aGlzLnBsYXllclZlbC56ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAodGhpcy5wbGF5ZXJWZWwueiwgbW92ZURpci56ICogd2Fsa1NwZWVkLCBNYXRoLm1pbigxLCBkdCAqIDEyKSk7XG4gICAgICBpZiAodGhpcy5vbkdyb3VuZCAmJiB2ZXJ0SW5wdXQgPiAwKSB7XG4gICAgICAgIHRoaXMucGxheWVyVmVsLnkgPSA2LjI7XG4gICAgICAgIHRoaXMub25Hcm91bmQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMucGxheWVyVmVsLnkgLT0gMTcuNSAqIGR0O1xuICAgICAgdGhpcy5wbGF5ZXJQb3MuYWRkU2NhbGVkVmVjdG9yKHRoaXMucGxheWVyVmVsLCBkdCk7XG5cbiAgICAgIGNvbnN0IG5ld0Zsb29yID0gZ2V0VGVycmFpbkhlaWdodCh0aGlzLnBsYXllclBvcy54LCB0aGlzLnBsYXllclBvcy56KTtcbiAgICAgIGlmICh0aGlzLnBsYXllclBvcy55IDw9IG5ld0Zsb29yICsgMS42NSkge1xuICAgICAgICB0aGlzLnBsYXllclBvcy55ID0gbmV3Rmxvb3IgKyAxLjY1O1xuICAgICAgICB0aGlzLnBsYXllclZlbC55ID0gMDtcbiAgICAgICAgdGhpcy5vbkdyb3VuZCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xhbXAgaW5zaWRlIGNvdmUgYXJlbmEgYm91bmRzXG4gICAgdGhpcy5wbGF5ZXJQb3MueCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLnBsYXllclBvcy54LCAtMzQsIDM0KTtcbiAgICB0aGlzLnBsYXllclBvcy56ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKHRoaXMucGxheWVyUG9zLnosIC0zNSwgMzQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFUcmFuc2Zvcm0oKTogdm9pZCB7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weSh0aGlzLnBsYXllclBvcyk7XG4gICAgdGhpcy5jYW1lcmEucm90YXRpb24uc2V0KHRoaXMucGl0Y2gsIHRoaXMueWF3LCAwLCAnWVhaJyk7XG4gIH1cblxuICBwcml2YXRlIGZpbmROZWFyZXN0SW50ZXJhY3RhYmxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHJhbmdlID0gdGhpcy5sZW5zQWN0aXZlID8gNS42IDogNC40O1xuICAgIGxldCBiZXN0U3BlYzogeyBzcGVjOiBTcGVjaW1lblZpc3VhbDsgZGlzdDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmVudGl0aWVzLnNwZWNpbWVucykge1xuICAgICAgaWYgKHMuY29sbGVjdGVkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHMueCAtIHRoaXMucGxheWVyUG9zLngsIHMueiAtIHRoaXMucGxheWVyUG9zLnopO1xuICAgICAgaWYgKGQgPD0gcmFuZ2UgJiYgKCFiZXN0U3BlYyB8fCBkIDwgYmVzdFNwZWMuZGlzdCkpIHtcbiAgICAgICAgYmVzdFNwZWMgPSB7IHNwZWM6IHMsIGRpc3Q6IGQgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBkcnVtRGlzdCA9IE1hdGguaHlwb3QoUkFJTl9EUlVNX1BPUy54IC0gdGhpcy5wbGF5ZXJQb3MueCwgUkFJTl9EUlVNX1BPUy56IC0gdGhpcy5wbGF5ZXJQb3Mueik7XG4gICAgY29uc3QgYmFsbG9vbkRpc3QgPSBNYXRoLmh5cG90KEJBTExPT05fUEFELnggLSB0aGlzLnBsYXllclBvcy54LCBCQUxMT09OX1BBRC56IC0gdGhpcy5wbGF5ZXJQb3Mueik7XG5cbiAgICBpZiAoYmFsbG9vbkRpc3QgPD0gNi4yICYmIHRoaXMuaXNCYWxsb29uVW5sb2NrZWQoKSkge1xuICAgICAgdGhpcy5uZWFyZXN0VGFyZ2V0ID0geyB0eXBlOiAnYmFsbG9vbicsIGRpc3Q6IGJhbGxvb25EaXN0IH07XG4gICAgfSBlbHNlIGlmIChiZXN0U3BlYykge1xuICAgICAgdGhpcy5uZWFyZXN0VGFyZ2V0ID0geyB0eXBlOiAnc3BlY2ltZW4nLCBzcGVjOiBiZXN0U3BlYy5zcGVjLCBkaXN0OiBiZXN0U3BlYy5kaXN0IH07XG4gICAgfSBlbHNlIGlmIChkcnVtRGlzdCA8PSA0LjIpIHtcbiAgICAgIHRoaXMubmVhcmVzdFRhcmdldCA9IHsgdHlwZTogJ2RydW0nLCBkaXN0OiBkcnVtRGlzdCB9O1xuICAgIH0gZWxzZSBpZiAoYmFsbG9vbkRpc3QgPD0gNi4yKSB7XG4gICAgICB0aGlzLm5lYXJlc3RUYXJnZXQgPSB7IHR5cGU6ICdiYWxsb29uJywgZGlzdDogYmFsbG9vbkRpc3QgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5uZWFyZXN0VGFyZ2V0ID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFByb21wdEluZm8oKTogeyB0ZXh0OiBzdHJpbmc7IGxvY2tlZFJhaW46IGJvb2xlYW47IHRhcmdldFJlYWR5OiBib29sZWFuIH0gfCBudWxsIHtcbiAgICBpZiAoIXRoaXMubmVhcmVzdFRhcmdldCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKHRoaXMubmVhcmVzdFRhcmdldC50eXBlID09PSAnZHJ1bScpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHRleHQ6ICdbRSAvIENsaWNrXSBTdHJpa2UgUmFpbiBEcnVtIHRvIHN1bW1vbiB0cm9waWNhbCByYWluJyxcbiAgICAgICAgbG9ja2VkUmFpbjogZmFsc2UsXG4gICAgICAgIHRhcmdldFJlYWR5OiB0cnVlLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKHRoaXMubmVhcmVzdFRhcmdldC50eXBlID09PSAnYmFsbG9vbicpIHtcbiAgICAgIHJldHVybiB0aGlzLmlzQmFsbG9vblVubG9ja2VkKClcbiAgICAgICAgPyB7IHRleHQ6ICdbRSAvIENsaWNrXSBCb2FyZCBHaWFudCBNdXNocm9vbSBCYWxsb29uICYgRXNjYXBlIScsIGxvY2tlZFJhaW46IGZhbHNlLCB0YXJnZXRSZWFkeTogdHJ1ZSB9XG4gICAgICAgIDoge1xuICAgICAgICAgICAgdGV4dDogYEdpYW50IE11c2hyb29tIEJhbGxvb24gKENvbGxlY3QgJHt0aGlzLmdldE15Y29yYWxDb3VudCgpfS80IE15Y29yYWwgJiAke3RoaXMuZ2V0U3BvcmVDb3VudCgpfS8ke1NQT1JFU19SRVFVSVJFRF9UT19FU0NBUEV9IFNwb3JlcylgLFxuICAgICAgICAgICAgbG9ja2VkUmFpbjogZmFsc2UsXG4gICAgICAgICAgICB0YXJnZXRSZWFkeTogZmFsc2UsXG4gICAgICAgICAgfTtcbiAgICB9XG4gICAgY29uc3Qgc3BlYyA9IHRoaXMubmVhcmVzdFRhcmdldC5zcGVjO1xuICAgIGlmIChzcGVjLmRlZi5yZXF1aXJlc1JhaW4gJiYgIXRoaXMucmFpbkFjdGl2ZSkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgdGV4dDogJ0Rvcm1hbnQgU3BvcmUgXHUyMDE0IFNwcm91dHMgZHVyaW5nIFRyb3BpY2FsIFJhaW4gKG9yIHN0cmlrZSBCZWFjaCBSYWluIERydW0pJyxcbiAgICAgICAgbG9ja2VkUmFpbjogdHJ1ZSxcbiAgICAgICAgdGFyZ2V0UmVhZHk6IGZhbHNlLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHRleHQ6XG4gICAgICAgIHNwZWMuZGVmLmtpbmQgPT09ICdteWNvcmFsJ1xuICAgICAgICAgID8gJ1tFIC8gQ2xpY2tdIE1hZ25pZnkgJiBJZGVudGlmeSBNeWNvcmFsIFNwZWNpbWVuJ1xuICAgICAgICAgIDogJ1tFIC8gQ2xpY2tdIE1hZ25pZnkgJiBJZGVudGlmeSBGdW5nYWwgU3BvcmUnLFxuICAgICAgbG9ja2VkUmFpbjogZmFsc2UsXG4gICAgICB0YXJnZXRSZWFkeTogdHJ1ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDb21wYXNzVGV4dCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IHBoYXNlID0gdGhpcy5nZXRQaGFzZSgpO1xuICAgIGlmIChwaGFzZSA9PT0gMykge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGgucm91bmQoTWF0aC5oeXBvdChCQUxMT09OX1BBRC54IC0gdGhpcy5wbGF5ZXJQb3MueCwgQkFMTE9PTl9QQUQueiAtIHRoaXMucGxheWVyUG9zLnopKTtcbiAgICAgIHJldHVybiBgRXNjYXBlIFRhcmdldDogQ2xpZmZzaWRlIE11c2hyb29tIEJhbGxvb24gKCR7ZGlzdH1tKWA7XG4gICAgfVxuICAgIGNvbnN0IHdhbnRlZEtpbmQgPSBwaGFzZSA9PT0gMSA/ICdteWNvcmFsJyA6ICdzcG9yZSc7XG4gICAgbGV0IGJlc3Q6IFNwZWNpbWVuVmlzdWFsIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuZW50aXRpZXMuc3BlY2ltZW5zKSB7XG4gICAgICBpZiAocy5jb2xsZWN0ZWQgfHwgcy5kZWYua2luZCAhPT0gd2FudGVkS2luZCkgY29udGludWU7XG4gICAgICBpZiAocy5kZWYucmVxdWlyZXNSYWluICYmICF0aGlzLnJhaW5BY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3Qocy54IC0gdGhpcy5wbGF5ZXJQb3MueCwgcy56IC0gdGhpcy5wbGF5ZXJQb3Mueik7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdCA9IHM7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghYmVzdCkge1xuICAgICAgcmV0dXJuICdSYWluLXNwcm91dGluZyBzcG9yZXMgYWhlYWQhIFdhaXQgZm9yIHJhaW4gb3Igc3RyaWtlIHRoZSBCZWFjaCBSYWluIERydW0uJztcbiAgICB9XG4gICAgY29uc3QgZHggPSBiZXN0LnggLSB0aGlzLnBsYXllclBvcy54O1xuICAgIGNvbnN0IGR6ID0gYmVzdC56IC0gdGhpcy5wbGF5ZXJQb3MuejtcbiAgICBjb25zdCBkaXIgPSBgJHtkeiA+IDIgPyAnTGFnb29uICcgOiBkeiA8IC0yID8gJ0p1bmdsZSAnIDogJyd9JHtkeCA+IDMgPyAnRWFzdCcgOiBkeCA8IC0zID8gJ1dlc3QnIDogJyd9YC50cmltKCkgfHwgJ0FoZWFkJztcbiAgICByZXR1cm4gYE5lYXJlc3QgJHt3YW50ZWRLaW5kID09PSAnbXljb3JhbCcgPyAnTXljb3JhbCcgOiAnU3BvcmUnfTogJHtNYXRoLnJvdW5kKGJlc3REaXN0KX1tICgke2Rpcn0pYDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBoYXNlOiB0aGlzLmdldFBoYXNlKCksXG4gICAgICBteWNvcmFsRm91bmQ6IHRoaXMuZ2V0TXljb3JhbENvdW50KCksXG4gICAgICBteWNvcmFsVG90YWw6IDQsXG4gICAgICBzcG9yZXNGb3VuZDogdGhpcy5nZXRTcG9yZUNvdW50KCksXG4gICAgICBzcG9yZXNSZXF1aXJlZDogU1BPUkVTX1JFUVVJUkVEX1RPX0VTQ0FQRSxcbiAgICAgIHNwb3Jlc1RvdGFsOiAxMCxcbiAgICAgIGJhbGxvb25VbmxvY2tlZDogdGhpcy5pc0JhbGxvb25VbmxvY2tlZCgpLFxuICAgICAgcmFpbkFjdGl2ZTogdGhpcy5yYWluQWN0aXZlLFxuICAgICAgcmFpbkNvdW50ZG93bjogTWF0aC5tYXgoMCwgdGhpcy5yYWluQ291bnRkb3duKSxcbiAgICAgIGxlbnNBY3RpdmU6IHRoaXMubGVuc0FjdGl2ZSxcbiAgICAgIGpvdXJuYWxPcGVuOiB0aGlzLmpvdXJuYWxPcGVuLFxuICAgICAgaW5zcGVjdGluZ0lkOiB0aGlzLmluc3BlY3RpbmdTcGVjID8gdGhpcy5pbnNwZWN0aW5nU3BlYy51aWQgOiBudWxsLFxuICAgICAgdW5kZXJ3YXRlcjogdGhpcy51bmRlcndhdGVyLFxuICAgICAgcG9pbnRlckxvY2tlZDogdGhpcy5wb2ludGVyTG9ja2VkLFxuICAgICAgZWxhcHNlZFNlY29uZHM6IE1hdGgucm91bmQodGhpcy5lbGFwc2VkU2Vjb25kcyAqIDEwKSAvIDEwLFxuICAgICAgY3JhYlN0ZWFsczogdGhpcy5jcmFiU3RlYWxzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5wbGF5ZXJQb3MueCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5wbGF5ZXJQb3MueSAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHo6IE1hdGgucm91bmQodGhpcy5wbGF5ZXJQb3MueiAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHlhdzogTWF0aC5yb3VuZCh0aGlzLnlhdyAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHBpdGNoOiBNYXRoLnJvdW5kKHRoaXMucGl0Y2ggKiAxMDApIC8gMTAwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICAgIHRoaXMudGltZXIudXBkYXRlKG5vdyk7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgdGhpcy50aW1lci5nZXREZWx0YSgpKSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5jb21wb3Nlci5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBjb25zdCBzdGVwRHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oTWF0aC5taW4oMC4wNSwgc3RlcER0KSk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5jb21wb3Nlci5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIHNlbGYuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlTGVucygpIHtcbiAgICAgICAgc2VsZi50b2dnbGVMZW5zKCk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlSm91cm5hbCgpIHtcbiAgICAgICAgc2VsZi50b2dnbGVKb3VybmFsKCk7XG4gICAgICB9LFxuICAgICAgdG9nZ2xlUmFpbigpIHtcbiAgICAgICAgc2VsZi50b2dnbGVSYWluKCk7XG4gICAgICB9LFxuICAgICAgbW92ZVRvTmVhcmVzdE9iamVjdGl2ZSgpIHtcbiAgICAgICAgY29uc3QgcGhhc2UgPSBzZWxmLmdldFBoYXNlKCk7XG4gICAgICAgIGlmIChwaGFzZSA9PT0gMykge1xuICAgICAgICAgIHNlbGYucGxheWVyUG9zLnNldChCQUxMT09OX1BBRC54IC0gMiwgQkFMTE9PTl9QQUQueSArIDEuNjUsIEJBTExPT05fUEFELnogKyAyKTtcbiAgICAgICAgICBzZWxmLnlhdyA9IC0wLjY7XG4gICAgICAgICAgc2VsZi5maW5kTmVhcmVzdEludGVyYWN0YWJsZSgpO1xuICAgICAgICAgIHJldHVybiAnYmFsbG9vbic7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3Qgd2FudGVkID0gcGhhc2UgPT09IDEgPyAnbXljb3JhbCcgOiAnc3BvcmUnO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSBzZWxmLmVudGl0aWVzLnNwZWNpbWVucy5maW5kKFxuICAgICAgICAgIChzKSA9PiAhcy5jb2xsZWN0ZWQgJiYgcy5kZWYua2luZCA9PT0gd2FudGVkICYmICghcy5kZWYucmVxdWlyZXNSYWluIHx8IHNlbGYucmFpbkFjdGl2ZSlcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKCF0YXJnZXQpIHJldHVybiBudWxsO1xuICAgICAgICBjb25zdCB5ID0gZ2V0VGVycmFpbkhlaWdodCh0YXJnZXQueCwgdGFyZ2V0LnopO1xuICAgICAgICBzZWxmLnBsYXllclBvcy5zZXQodGFyZ2V0LngsIHRhcmdldC5kZWYua2luZCA9PT0gJ215Y29yYWwnID8gTWF0aC5taW4oLTAuNCwgeSArIDEuMCkgOiB5ICsgMS42NSwgdGFyZ2V0LnogLSAyLjApO1xuICAgICAgICBzZWxmLnlhdyA9IE1hdGguUEk7XG4gICAgICAgIHNlbGYuZmluZE5lYXJlc3RJbnRlcmFjdGFibGUoKTtcbiAgICAgICAgcmV0dXJuIHRhcmdldC51aWQ7XG4gICAgICB9LFxuICAgICAgaW5zcGVjdE5lYXJlc3QoKSB7XG4gICAgICAgIHNlbGYuZmluZE5lYXJlc3RJbnRlcmFjdGFibGUoKTtcbiAgICAgICAgc2VsZi5oYW5kbGVJbnRlcmFjdCgpO1xuICAgICAgICByZXR1cm4gc2VsZi5pbnNwZWN0aW5nU3BlYyAhPT0gbnVsbDtcbiAgICAgIH0sXG4gICAgICBhbnN3ZXJJbnNwZWN0aW9uKGFuc3dlcjogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmFuc3dlckluc3BlY3Rpb24oYW5zd2VyKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEhvd2wsIEhvd2xlciB9IGZyb20gJ2hvd2xlcic7XG5cbmV4cG9ydCB0eXBlIEJnbVpvbmUgPSAnc3VubnknIHwgJ3JhaW4nIHwgJ3VuZGVyd2F0ZXInO1xuXG5leHBvcnQgY2xhc3MgU291bmRNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBiZ206IFJlY29yZDxCZ21ab25lLCBIb3dsPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNmeDogUmVjb3JkPHN0cmluZywgSG93bD4gPSB7fTtcbiAgcHJpdmF0ZSBjdXJyZW50Wm9uZTogQmdtWm9uZSA9ICdzdW5ueSc7XG4gIHByaXZhdGUgc3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIG11dGVkID0gZmFsc2U7XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXJ0ZWQpIHJldHVybjtcbiAgICB0aGlzLnN0YXJ0ZWQgPSB0cnVlO1xuXG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYmdtID0ge1xuICAgICAgICBzdW5ueTogbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbV9zdW5ueS5tcDMnXSwgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0IH0pLFxuICAgICAgICByYWluOiBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vYmdtX3JhaW4ubXAzJ10sIGxvb3A6IHRydWUsIHZvbHVtZTogMC4wIH0pLFxuICAgICAgICB1bmRlcndhdGVyOiBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vYmdtX3VuZGVyd2F0ZXIubXAzJ10sIGxvb3A6IHRydWUsIHZvbHVtZTogMC4wIH0pLFxuICAgICAgfTtcblxuICAgICAgY29uc3Qgc2Z4TmFtZXMgPSBbJ2NoaW1lJywgJ2NyYWInLCAnc3BsYXNoJywgJ2xlbnMnLCAnc3RpY2tlcicsICdiYWxsb29uJ107XG4gICAgICBmb3IgKGNvbnN0IG5hbWUgb2Ygc2Z4TmFtZXMpIHtcbiAgICAgICAgdGhpcy5zZnhbbmFtZV0gPSBuZXcgSG93bCh7XG4gICAgICAgICAgc3JjOiBbYGFzc2V0cy9hdWRpby9zZnhfJHtuYW1lfS53YXZgXSxcbiAgICAgICAgICB2b2x1bWU6IG5hbWUgPT09ICdiYWxsb29uJyA/IDAuNjUgOiAwLjU1LFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5iZ20uc3VubnkucGxheSgpO1xuICAgICAgdGhpcy5iZ20ucmFpbi5wbGF5KCk7XG4gICAgICB0aGlzLmJnbS51bmRlcndhdGVyLnBsYXkoKTtcbiAgICAgIHRoaXMuYXBwbHlab25lVm9sdW1lcyh0cnVlKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNhZmUgZmFsbGJhY2sgaW4gaGVhZGxlc3MvYXVkaW8tcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0Wm9uZSh6b25lOiBCZ21ab25lKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY3VycmVudFpvbmUgPT09IHpvbmUpIHJldHVybjtcbiAgICB0aGlzLmN1cnJlbnRab25lID0gem9uZTtcbiAgICB0aGlzLmFwcGx5Wm9uZVZvbHVtZXMoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVpvbmVWb2x1bWVzKGltbWVkaWF0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ20pIHJldHVybjtcbiAgICBjb25zdCB0YXJnZXQ6IFJlY29yZDxCZ21ab25lLCBudW1iZXI+ID0ge1xuICAgICAgc3Vubnk6IHRoaXMuY3VycmVudFpvbmUgPT09ICdzdW5ueScgPyAwLjM0IDogMC4wLFxuICAgICAgcmFpbjogdGhpcy5jdXJyZW50Wm9uZSA9PT0gJ3JhaW4nID8gMC4zNiA6IDAuMCxcbiAgICAgIHVuZGVyd2F0ZXI6IHRoaXMuY3VycmVudFpvbmUgPT09ICd1bmRlcndhdGVyJyA/IDAuMzggOiAwLjAsXG4gICAgfTtcbiAgICBjb25zdCBtcyA9IGltbWVkaWF0ZSA/IDUwIDogNzUwO1xuICAgIChPYmplY3Qua2V5cyh0aGlzLmJnbSkgYXMgQmdtWm9uZVtdKS5mb3JFYWNoKCh6KSA9PiB7XG4gICAgICBjb25zdCB0cmFjayA9IHRoaXMuYmdtIVt6XTtcbiAgICAgIHRyYWNrLmZhZGUodHJhY2sudm9sdW1lKCksIHRhcmdldFt6XSwgbXMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlTZngobmFtZTogJ2NoaW1lJyB8ICdjcmFiJyB8ICdzcGxhc2gnIHwgJ2xlbnMnIHwgJ3N0aWNrZXInIHwgJ2JhbGxvb24nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YXJ0ZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLnNmeFtuYW1lXT8ucGxheSgpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubXV0ZWQgPSAhdGhpcy5tdXRlZDtcbiAgICB0cnkge1xuICAgICAgSG93bGVyLm11dGUodGhpcy5tdXRlZCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmVcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxufVxuIiwgImNvbnN0IG1lbUZhbGxiYWNrID0gbmV3IE1hcDxzdHJpbmcsIHVua25vd24+KCk7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2F2ZWRQcm9maWxlIHtcbiAgYmVzdFRpbWVTZWNvbmRzOiBudW1iZXIgfCBudWxsO1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgdW5sb2NrZWRTdGlja2Vyczogc3RyaW5nW107XG59XG5cbmNvbnN0IERFRkFVTFRfUFJPRklMRTogU2F2ZWRQcm9maWxlID0ge1xuICBiZXN0VGltZVNlY29uZHM6IG51bGwsXG4gIGJlc3RTY29yZTogMCxcbiAgdW5sb2NrZWRTdGlja2VyczogW10sXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFByb2ZpbGUoKTogUHJvbWlzZTxTYXZlZFByb2ZpbGU+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZSkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBzdG9yYWdlLmdldDxQYXJ0aWFsPFNhdmVkUHJvZmlsZT4gfCBudWxsPignbXljb3JhbF9wcm9maWxlJywgbnVsbCksXG4gICAgICAgIG5ldyBQcm9taXNlPG51bGw+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KCgpID0+IHJlc29sdmUobnVsbCksIDYwMCkpLFxuICAgICAgXSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgYmVzdFRpbWVTZWNvbmRzOlxuICAgICAgICAgICAgdHlwZW9mIHJhdy5iZXN0VGltZVNlY29uZHMgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFRpbWVTZWNvbmRzKVxuICAgICAgICAgICAgICA/IHJhdy5iZXN0VGltZVNlY29uZHNcbiAgICAgICAgICAgICAgOiBudWxsLFxuICAgICAgICAgIGJlc3RTY29yZTpcbiAgICAgICAgICAgIHR5cGVvZiByYXcuYmVzdFNjb3JlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTY29yZSlcbiAgICAgICAgICAgICAgPyByYXcuYmVzdFNjb3JlXG4gICAgICAgICAgICAgIDogMCxcbiAgICAgICAgICB1bmxvY2tlZFN0aWNrZXJzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFN0aWNrZXJzKVxuICAgICAgICAgICAgPyByYXcudW5sb2NrZWRTdGlja2Vycy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICAgICAgICA6IFtdLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCBiYWNrIGNsZWFubHkgaWYgcGxhdGZvcm0gc3RvcmFnZSB1bmF2YWlsYWJsZVxuICAgIH1cbiAgfVxuICBjb25zdCBtZW0gPSBtZW1GYWxsYmFjay5nZXQoJ215Y29yYWxfcHJvZmlsZScpIGFzIFNhdmVkUHJvZmlsZSB8IHVuZGVmaW5lZDtcbiAgcmV0dXJuIG1lbSA/IHsgLi4uREVGQVVMVF9QUk9GSUxFLCAuLi5tZW0gfSA6IHsgLi4uREVGQVVMVF9QUk9GSUxFIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlUHJvZmlsZShwcm9maWxlOiBTYXZlZFByb2ZpbGUpOiBQcm9taXNlPHZvaWQ+IHtcbiAgbWVtRmFsbGJhY2suc2V0KCdteWNvcmFsX3Byb2ZpbGUnLCBwcm9maWxlKTtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBzdG9yYWdlLnNldCgnbXljb3JhbF9wcm9maWxlJywgcHJvZmlsZSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgdHJhbnNpZW50IGhvc3Qgc3RvcmFnZSBlcnJvcnNcbiAgICB9XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhZmUgbm8tb3Agb3V0c2lkZSBwbGF0Zm9ybSBpZnJhbWVcbiAgfVxufVxuIiwgImltcG9ydCB7IE1vcnBob2xvZ3lJZCwgU3BlY2ltZW5EZWZpbml0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTVlDT1JBTF9BTlNXRVJTID0gW1xuICAnVHJ1ZSBIeXBoYWUnLFxuICAnUHNldWRvaHlwaGFlJyxcbiAgJ1NlcHRhdGVkIEh5cGhhZScsXG4gICdBc2VwdGF0ZSBIeXBoYWUnLFxuXSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IFNQT1JFX0FOU1dFUlMgPSBbXG4gICdBcnRocm9jb25pZGlhJyxcbiAgJ1BoaWFsb2NvbmlkaWEnLFxuICAnQXNjb3Nwb3JlcycsXG4gICdCYXNpZGlvc3BvcmVzJyxcbiAgJ1Nwb3Jhbmdpb3Nwb3JlcycsXG4gICdCbGFzdG9jb25pZGlhJyxcbiAgJ0NobGFteWRvY29uaWRpYScsXG4gICdaeWdvc3BvcmUnLFxuICAnVHViZXJjdWxhdGUgbWFjcm9jb25pZGlhJyxcbiAgJ1NwaGVydWxlJyxcbl0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBTUEVDSU1FTl9ERUZTOiBTcGVjaW1lbkRlZmluaXRpb25bXSA9IFtcbiAgLy8gUGhhc2UgMTogVW5kZXJ3YXRlciBNeWNvcmFsICg0IG1vcnBob2xvZ2llcylcbiAge1xuICAgIGlkOiAndHJ1ZV9oeXBoYWUnLFxuICAgIG5hbWU6ICdUcnVlIEh5cGhhZScsXG4gICAga2luZDogJ215Y29yYWwnLFxuICAgIGhhYml0YXQ6ICdyZWVmJyxcbiAgICBtb2RlbEZpbGU6ICdhc3NldHMvbW9kZWxzL215Y29yYWxfdHJ1ZS5nbGInLFxuICAgIHRpbnRIZXg6ICcjZjA2ZTkyJyxcbiAgICBzdW1tYXJ5OiAnVW5pZm9ybSwgcGFyYWxsZWwtd2FsbGVkIGN5bGluZHJpY2FsIGZpbGFtZW50cyBlbWVyZ2luZyBzdHJhaWdodCB3aXRob3V0IHBpbmNoIHBvaW50cy4nLFxuICAgIG1pY3JvSGludDogJ0xvb2sgZm9yIHNtb290aCwgcGFyYWxsZWwgY2VsbCB3YWxscyB3aXRoIG5vIGNvbnN0cmljdGlvbnMgYXQganVuY3Rpb25zLicsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1VuaWZvcm0sIHBhcmFsbGVsLXdhbGxlZCBmdW5nYWwgZmlsYW1lbnRzIGVtZXJnaW5nIGZyb20gYSBnZXJtIHR1YmUgd2l0aG91dCBjb25zdHJpY3Rpb25zJyxcbiAgICAgICAgYW5zd2VyOiAnVHJ1ZSBIeXBoYWUnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwc2V1ZG9oeXBoYWUnLFxuICAgIG5hbWU6ICdQc2V1ZG9oeXBoYWUnLFxuICAgIGtpbmQ6ICdteWNvcmFsJyxcbiAgICBoYWJpdGF0OiAncmVlZicsXG4gICAgbW9kZWxGaWxlOiAnYXNzZXRzL21vZGVscy9teWNvcmFsX3BzZXVkby5nbGInLFxuICAgIHRpbnRIZXg6ICcjZjU5MjU0JyxcbiAgICBzdW1tYXJ5OiAnQ2hhaW5zIG9mIGVsb25nYXRlZCBidWRkaW5nIHllYXN0IGNlbGxzIHBpbmNoZWQgdGlnaHRseSBhdCBldmVyeSBqdW5jdGlvbiBsaWtlIGxpbmtlZCBzYXVzYWdlcy4nLFxuICAgIG1pY3JvSGludDogJ05vdGljZSB0aGUgcGluY2hlZCwgc2F1c2FnZS1saW5rIGNvbnN0cmljdGlvbnMgc2VwYXJhdGluZyBlYWNoIGVsb25nYXRlZCBidWQuJyxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnU2F1c2FnZS1saWtlIGNoYWlucyBvZiBlbG9uZ2F0ZWQgYnVkZGluZyBjZWxscyBwaW5jaGVkIGF0IGp1bmN0aW9ucyAoc2VlbiBpbiBDYW5kaWRhKScsXG4gICAgICAgIGFuc3dlcjogJ1BzZXVkb2h5cGhhZScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlcHRhdGVkX2h5cGhhZScsXG4gICAgbmFtZTogJ1NlcHRhdGVkIEh5cGhhZScsXG4gICAga2luZDogJ215Y29yYWwnLFxuICAgIGhhYml0YXQ6ICdyZWVmJyxcbiAgICBtb2RlbEZpbGU6ICdhc3NldHMvbW9kZWxzL215Y29yYWxfc2VwdGF0ZS5nbGInLFxuICAgIHRpbnRIZXg6ICcjMzVkNmM4JyxcbiAgICBzdW1tYXJ5OiAnQnJhbmNoaW5nIGh5cGhhZSBwYXJ0aXRpb25lZCBpbnRvIGNlbGx1bGFyIGNvbXBhcnRtZW50cyBieSBjcmlzcCBjcm9zcy13YWxscyAoc2VwdGEpIGF0IH40NVx1MDBCMCBhbmdsZXMuJyxcbiAgICBtaWNyb0hpbnQ6ICdEaXN0aW5jdCBnbG93aW5nIGNyb3NzLXdhbGxzIChzZXB0YSkgc2VnbWVudCBlYWNoIGZpbGFtZW50IHdpdGggYWN1dGUgNDVcdTAwQjAgZm9ya3MuJyxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnRnVuZ2FsIGZpbGFtZW50cyBkaXZpZGVkIGludG8gbmVhdCBjb21wYXJ0bWVudHMgYnkgY3Jvc3Mtd2FsbHMgd2l0aCA0NVx1MDBCMCBicmFuY2hpbmcnLFxuICAgICAgICBhbnN3ZXI6ICdTZXB0YXRlZCBIeXBoYWUnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhc2VwdGF0ZV9oeXBoYWUnLFxuICAgIG5hbWU6ICdBc2VwdGF0ZSBIeXBoYWUnLFxuICAgIGtpbmQ6ICdteWNvcmFsJyxcbiAgICBoYWJpdGF0OiAncmVlZicsXG4gICAgbW9kZWxGaWxlOiAnYXNzZXRzL21vZGVscy9teWNvcmFsX2FzZXB0YXRlLmdsYicsXG4gICAgdGludEhleDogJyNhNzZlZjUnLFxuICAgIHN1bW1hcnk6ICdCcm9hZCwgcmliYm9uLWxpa2UgY29lbm9jeXRpYyB0dWJlcyBsYWNraW5nIGNyb3NzLXdhbGxzLCBicmFuY2hpbmcgYXQgd2lkZSB+OTBcdTAwQjAgYW5nbGVzLicsXG4gICAgbWljcm9IaW50OiAnQnJvYWQgdW5pbnRlcnJ1cHRlZCByaWJib24gdHViZXMgd2l0aCB6ZXJvIHNlcHRhIGFuZCB3aWRlIDkwXHUwMEIwIGJyYW5jaGVzLicsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1dpZGUsIHJpYmJvbi1saWtlIGNvbnRpbnVvdXMgY29lbm9jeXRpYyB0dWJlcyBsYWNraW5nIGNyb3NzLXdhbGxzIHdpdGggOTBcdTAwQjAgYnJhbmNoZXMnLFxuICAgICAgICBhbnN3ZXI6ICdBc2VwdGF0ZSBIeXBoYWUnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIFBoYXNlIDI6IExhbmQgJiBKdW5nbGUgRnVuZ2FsIFNwb3JlcyAoMTAgdW5pcXVlIHNwb3JlIHR5cGVzLCBhbGwgMzAgdXNlciBwcm9tcHRzKVxuICB7XG4gICAgaWQ6ICdhcnRocm9jb25pZGlhJyxcbiAgICBuYW1lOiAnQXJ0aHJvY29uaWRpYScsXG4gICAga2luZDogJ3Nwb3JlJyxcbiAgICBoYWJpdGF0OiAnanVuZ2xlJyxcbiAgICB0aW50SGV4OiAnI2Y1Yjg0MScsXG4gICAgc3VtbWFyeTogJ0JhcnJlbC1zaGFwZWQgYXNleHVhbCBzcG9yZXMgZm9ybWVkIHdoZW4gZXhpc3RpbmcgaHlwaGFsIHNlZ21lbnRzIGZyYWdtZW50IGFwYXJ0LicsXG4gICAgbWljcm9IaW50OiAnQWx0ZXJuYXRpbmcgYmFycmVsLXNoYXBlZCBjZWxscyBzbmFwcGluZyBkaXJlY3RseSBvdXQgb2YgYSBzZWdtZW50ZWQgaHlwaGEuJyxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHsgcHJvbXB0OiAnU3BvcmVzIGZyb20gaHlwaGFsIGZyYWdtZW50YXRpb24nLCBhbnN3ZXI6ICdBcnRocm9jb25pZGlhJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTcG9yZXMgaW4gQ29jY2lkaW9pZGVzIG1vbGQnLCBhbnN3ZXI6ICdBcnRocm9jb25pZGlhJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTcG9yZXMgZnJvbSBicm9rZW4gaHlwaGFlJywgYW5zd2VyOiAnQXJ0aHJvY29uaWRpYScgfSxcbiAgICAgIHsgcHJvbXB0OiAnQmFycmVsLXNoYXBlZCBzcG9yZXMgb2YgQ29jY2lkaW9pZGVzJywgYW5zd2VyOiAnQXJ0aHJvY29uaWRpYScgfSxcbiAgICAgIHsgcHJvbXB0OiAnSHlwaGFsIHNlZ21lbnRzIGJlY29taW5nIHNwb3JlcycsIGFuc3dlcjogJ0FydGhyb2NvbmlkaWEnIH0sXG4gICAgICB7IHByb21wdDogJ0NvbmlkaWEgZm9ybWVkIGJ5IGZyYWdtZW50YXRpb24nLCBhbnN3ZXI6ICdBcnRocm9jb25pZGlhJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BoaWFsb2NvbmlkaWEnLFxuICAgIG5hbWU6ICdQaGlhbG9jb25pZGlhJyxcbiAgICBraW5kOiAnc3BvcmUnLFxuICAgIGhhYml0YXQ6ICdmbG93ZXInLFxuICAgIHRpbnRIZXg6ICcjMzlkOTk2JyxcbiAgICBzdW1tYXJ5OiAnQXNleHVhbCBjaGFpbnMgb2YgY29uaWRpYSBleHRydWRlZCBmcm9tIGZsYXNrLXNoYXBlZCBwaGlhbGlkZXMgb24gQXNwZXJnaWxsdXMgb3IgUGVuaWNpbGxpdW0gYnJ1c2hlcy4nLFxuICAgIG1pY3JvSGludDogJ0ZsYXNrLXNoYXBlZCBwaGlhbGlkZSB0aXBzIGV4dHJ1ZGluZyBiZWFkZWQgc3BvcmUgY2hhaW5zIGluIHJhZGlhdGluZyBvciBicnVzaCBoZWFkcy4nLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAgeyBwcm9tcHQ6ICdTcG9yZXMgb24gYW4gQXNwZXJnaWxsdXMgaGVhZCcsIGFuc3dlcjogJ1BoaWFsb2NvbmlkaWEnIH0sXG4gICAgICB7IHByb21wdDogJ1Nwb3JlcyBvbiBQZW5pY2lsbGl1bSBicnVzaGVzJywgYW5zd2VyOiAnUGhpYWxvY29uaWRpYScgfSxcbiAgICAgIHsgcHJvbXB0OiAnU3BvcmVzIG9uIGFuIEFzcGVyZ2lsbHVzIGNvbmlkaW9waG9yZScsIGFuc3dlcjogJ1BoaWFsb2NvbmlkaWEnIH0sXG4gICAgICB7IHByb21wdDogJ1Nwb3JlcyBvbiBQZW5pY2lsbGl1bSBjb25pZGlvcGhvcmVzJywgYW5zd2VyOiAnUGhpYWxvY29uaWRpYScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhc2Nvc3BvcmVzJyxcbiAgICBuYW1lOiAnQXNjb3Nwb3JlcycsXG4gICAga2luZDogJ3Nwb3JlJyxcbiAgICBoYWJpdGF0OiAnanVuZ2xlJyxcbiAgICByZXF1aXJlc1JhaW46IHRydWUsXG4gICAgdGludEhleDogJyM3ZWYyNTInLFxuICAgIHN1bW1hcnk6ICdTZXh1YWwgc3BvcmVzXHUyMDE0dHlwaWNhbGx5IGVpZ2h0XHUyMDE0Zm9ybWVkIGluc2lkZSBhIHByb3RlY3RpdmUgc2FjIGNhbGxlZCBhbiBhc2N1cy4nLFxuICAgIG1pY3JvSGludDogJ1RyYW5zbHVjZW50IHBvZC1saWtlIGFzY3VzIHNhYyBlbmNsb3NpbmcgZWlnaHQgbmVhdCBnb2xkZW4gc2V4dWFsIHNwb3Jlcy4nLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAgeyBwcm9tcHQ6ICdTZXh1YWwgc3BvcmVzIGluc2lkZSBhIHNhYycsIGFuc3dlcjogJ0FzY29zcG9yZXMnIH0sXG4gICAgICB7IHByb21wdDogJ09mdGVuIGVpZ2h0IHNwb3JlcyBwZXIgYXNjdXMnLCBhbnN3ZXI6ICdBc2Nvc3BvcmVzJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTZXh1YWwgc3BvcmVzIG9mIEFzY29teWNvdGEnLCBhbnN3ZXI6ICdBc2Nvc3BvcmVzJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTcG9yZXMgaW5zaWRlIFNhY2NoYXJvbXljZXMgYXNjaScsIGFuc3dlcjogJ0FzY29zcG9yZXMnIH0sXG4gICAgICB7IHByb21wdDogJ1Nwb3JlcyBlbmNsb3NlZCBpbiBhc2NpJywgYW5zd2VyOiAnQXNjb3Nwb3JlcycgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiYXNpZGlvc3BvcmVzJyxcbiAgICBuYW1lOiAnQmFzaWRpb3Nwb3JlcycsXG4gICAga2luZDogJ3Nwb3JlJyxcbiAgICBoYWJpdGF0OiAnbXVzaHJvb20nLFxuICAgIHJlcXVpcmVzUmFpbjogdHJ1ZSxcbiAgICB0aW50SGV4OiAnI2IzNjZmZicsXG4gICAgc3VtbWFyeTogJ1NleHVhbCBzcG9yZXNcdTIwMTRvZnRlbiBmb3VyXHUyMDE0Ym9ybmUgZXh0ZXJuYWxseSBvbiBjbHViLXNoYXBlZCBiYXNpZGlhIGFsb25nIG11c2hyb29tIGdpbGxzLicsXG4gICAgbWljcm9IaW50OiAnQ2x1Yi1zaGFwZWQgYmFzaWRpdW0gcGVyY2hlZCBvbiBtdXNocm9vbSBnaWxscyBob2xkaW5nIGZvdXIgZXh0ZXJuYWwgc3BvcmVzLicsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7IHByb21wdDogJ1NleHVhbCBzcG9yZXMgb24gbXVzaHJvb20gZ2lsbHMnLCBhbnN3ZXI6ICdCYXNpZGlvc3BvcmVzJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdPZnRlbiBmb3VyIHNwb3JlcyBwZXIgYmFzaWRpdW0nLCBhbnN3ZXI6ICdCYXNpZGlvc3BvcmVzJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTZXh1YWwgc3BvcmVzIG9mIEJhc2lkaW9teWNvdGEnLCBhbnN3ZXI6ICdCYXNpZGlvc3BvcmVzJyB9LFxuICAgICAgeyBwcm9tcHQ6ICdTZXh1YWwgc3BvcmVzIG9mIENyeXB0b2NvY2N1cycsIGFuc3dlcjogJ0Jhc2lkaW9zcG9yZXMnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3BvcmFuZ2lvc3BvcmVzJyxcbiAgICBuYW1lOiAnU3BvcmFuZ2lvc3BvcmVzJyxcbiAgICBraW5kOiAnc3BvcmUnLFxuICAgIGhhYml0YXQ6ICdibHVmZicsXG4gICAgdGludEhleDogJyM0ZWNkYzQnLFxuICAgIHN1bW1hcnk6ICdBc2V4dWFsIHNwb3JlcyBwYWNrZWQgaW5zaWRlIGEgc3RhbGtlZCBzcG9yYW5naXVtIHNhYyAoY2hhcmFjdGVyaXN0aWMgb2YgTXVjb3IgYW5kIFJoaXpvcHVzKS4nLFxuICAgIG1pY3JvSGludDogJ1JvdW5kIGdsb2JlLWxpa2Ugc2FjIGF0b3AgYW4gYWVyaWFsIHN0YWxrIGJ1cnN0aW5nIHdpdGggZGFyayBhc2V4dWFsIHNwb3Jlcy4nLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAgeyBwcm9tcHQ6ICdBc2V4dWFsIHNwb3JlcyBvZiBSaGl6b3B1cycsIGFuc3dlcjogJ1Nwb3Jhbmdpb3Nwb3JlcycgfSxcbiAgICAgIHsgcHJvbXB0OiAnQXNleHVhbCBzcG9yZXMgb2YgTXVjb3InLCBhbnN3ZXI6ICdTcG9yYW5naW9zcG9yZXMnIH0sXG4gICAgICB7IHByb21wdDogJ0FzZXh1YWwgc3BvcmVzIGluIGEgc3RhbGtlZCBzYWMnLCBhbnN3ZXI6ICdTcG9yYW5naW9zcG9yZXMnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmxhc3RvY29uaWRpYScsXG4gICAgbmFtZTogJ0JsYXN0b2NvbmlkaWEnLFxuICAgIGtpbmQ6ICdzcG9yZScsXG4gICAgaGFiaXRhdDogJ2Zsb3dlcicsXG4gICAgdGludEhleDogJyNmZjcwOTYnLFxuICAgIHN1bW1hcnk6ICdBc2V4dWFsIGJ1ZGRpbmcgZGF1Z2h0ZXIgY2VsbHMgcGluY2hpbmcgb2ZmIG1vdGhlciB5ZWFzdHMgbGlrZSBDYW5kaWRhIG9yIFJob2RvdG9ydWxhLicsXG4gICAgbWljcm9IaW50OiAnT3ZhbCBtb3RoZXIgeWVhc3QgY2VsbHMgcGluY2hpbmcgb3V0IHNtYWxsZXIgZGF1Z2h0ZXIgYnVkcy4nLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAgeyBwcm9tcHQ6ICdCdWRkaW5nIHllYXN0IGNlbGxzJywgYW5zd2VyOiAnQmxhc3RvY29uaWRpYScgfSxcbiAgICAgIHsgcHJvbXB0OiAnQnVkZGluZyBjZWxscyBvZiBDYW5kaWRhJywgYW5zd2VyOiAnQmxhc3RvY29uaWRpYScgfSxcbiAgICAgIHsgcHJvbXB0OiAnQnVkZGluZyBjZWxscyBvZiBSaG9kb3RvcnVsYScsIGFuc3dlcjogJ0JsYXN0b2NvbmlkaWEnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hsYW15ZG9jb25pZGlhJyxcbiAgICBuYW1lOiAnQ2hsYW15ZG9jb25pZGlhJyxcbiAgICBraW5kOiAnc3BvcmUnLFxuICAgIGhhYml0YXQ6ICdqdW5nbGUnLFxuICAgIHRpbnRIZXg6ICcjZmZkMTY2JyxcbiAgICBzdW1tYXJ5OiAnTGFyZ2UsIHRoaWNrLXdhbGxlZCByZXN0aW5nIGFzZXh1YWwgc3BvcmVzIGZvcm1lZCBhdCB0aGUgdGlwcyBvZiBDYW5kaWRhIHBzZXVkb2h5cGhhZS4nLFxuICAgIG1pY3JvSGludDogJ0VubGFyZ2VkLCBkb3VibGUtd2FsbGVkIHNwaGVyaWNhbCByZXN0aW5nIGNlbGwgc2l0dGluZyBhdCBhIGh5cGhhbCB0aXAuJyxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHsgcHJvbXB0OiAnVGhpY2std2FsbGVkIGNlbGxzIGZvdW5kIGluIENhbmRpZGEnLCBhbnN3ZXI6ICdDaGxhbXlkb2NvbmlkaWEnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnenlnb3Nwb3JlJyxcbiAgICBuYW1lOiAnWnlnb3Nwb3JlJyxcbiAgICBraW5kOiAnc3BvcmUnLFxuICAgIGhhYml0YXQ6ICdtdXNocm9vbScsXG4gICAgcmVxdWlyZXNSYWluOiB0cnVlLFxuICAgIHRpbnRIZXg6ICcjZmY4YzQyJyxcbiAgICBzdW1tYXJ5OiAnVGhpY2std2FsbGVkIGRhcmsgc2V4dWFsIHJlc3Rpbmcgc3BvcmUgZm9ybWVkIHdoZW4gdHdvIGNvbXBhdGlibGUgTXVjb3JhbGVzIGh5cGhhZSBmdXNlLicsXG4gICAgbWljcm9IaW50OiAnV2FydHksIHRoaWNrLXdhbGxlZCBkYXJrIHNwaGVyZSBzdXNwZW5kZWQgYmV0d2VlbiB0d28gZnVzaW5nIGh5cGhhbCBicmlkZ2VzLicsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7IHByb21wdDogJ1NleHVhbCByZXN0aW5nIHNwb3JlIG9mIFJoaXpvcHVzJywgYW5zd2VyOiAnWnlnb3Nwb3JlJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1YmVyY3VsYXRlX21hY3JvY29uaWRpYScsXG4gICAgbmFtZTogJ1R1YmVyY3VsYXRlIG1hY3JvY29uaWRpYScsXG4gICAga2luZDogJ3Nwb3JlJyxcbiAgICBoYWJpdGF0OiAnYmx1ZmYnLFxuICAgIHRpbnRIZXg6ICcjOTRmMjdmJyxcbiAgICBzdW1tYXJ5OiAnTGFyZ2UsIGdlYXItbGlrZSBzcGlrZWQgbWFjcm9jb25pZGlhIGRpYWdub3N0aWMgb2YgdGhlIEhpc3RvcGxhc21hIG1vbGQgcGhhc2UuJyxcbiAgICBtaWNyb0hpbnQ6ICdEaXN0aW5jdGl2ZSBjb2d3aGVlbC1saWtlIHNwaGVyZSBzdHVkZGVkIHdpdGggZmluZ2VyLWxpa2UgdHViZXJjbGVzLicsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7IHByb21wdDogJ01hY3JvY29uaWRpYSBvZiBIaXN0b3BsYXNtYSBtb2xkJywgYW5zd2VyOiAnVHViZXJjdWxhdGUgbWFjcm9jb25pZGlhJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwaGVydWxlJyxcbiAgICBuYW1lOiAnU3BoZXJ1bGUnLFxuICAgIGtpbmQ6ICdzcG9yZScsXG4gICAgaGFiaXRhdDogJ2JsdWZmJyxcbiAgICB0aW50SGV4OiAnIzVlZWFkNCcsXG4gICAgc3VtbWFyeTogJ0xhcmdlIHRoaWNrLXdhbGxlZCB0aXNzdWUgZm9ybSBvZiBDb2NjaWRpb2lkZXMgcGFja2VkIHRpZ2h0bHkgd2l0aCBodW5kcmVkcyBvZiBlbmRvc3BvcmVzLicsXG4gICAgbWljcm9IaW50OiAnR2lhbnQgcm91bmQgdGlzc3VlIGNhcHN1bGUgYnJpbW1pbmcgd2l0aCB0aW55IGludGVybmFsIGVuZG9zcG9yZXMuJyxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHsgcHJvbXB0OiAnVGlzc3VlIGZvcm0gb2YgQ29jY2lkaW9pZGVzJywgYW5zd2VyOiAnU3BoZXJ1bGUnIH0sXG4gICAgICB7IHByb21wdDogJ1JvdW5kIHRpc3N1ZSBzdHJ1Y3R1cmUgZmlsbGVkIHdpdGggZW5kb3Nwb3JlcycsIGFuc3dlcjogJ1NwaGVydWxlJyB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q2hvaWNlc0ZvclNwZWNpbWVuKGRlZjogU3BlY2ltZW5EZWZpbml0aW9uLCBzZWVkOiBudW1iZXIpOiBzdHJpbmdbXSB7XG4gIGlmIChkZWYua2luZCA9PT0gJ215Y29yYWwnKSB7XG4gICAgcmV0dXJuIFsuLi5NWUNPUkFMX0FOU1dFUlNdO1xuICB9XG4gIGNvbnN0IHBvb2wgPSBTUE9SRV9BTlNXRVJTLmZpbHRlcigoYSkgPT4gYSAhPT0gZGVmLm5hbWUpO1xuICAvLyBEZXRlcm1pbmlzdGljIHNodWZmbGUgb2YgZGlzdHJhY3RvcnMgYmFzZWQgb24gc2VlZFxuICBjb25zdCBjb3B5ID0gWy4uLnBvb2xdO1xuICBsZXQgcyA9IHNlZWQgKyBkZWYubmFtZS5sZW5ndGggKiAxNztcbiAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIHMgPSAocyAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSA+Pj4gMDtcbiAgICBjb25zdCBqID0gcyAlIChpICsgMSk7XG4gICAgW2NvcHlbaV0sIGNvcHlbal1dID0gW2NvcHlbal0sIGNvcHlbaV1dO1xuICB9XG4gIGNvbnN0IGNob2ljZXMgPSBbZGVmLm5hbWUsIGNvcHlbMF0sIGNvcHlbMV0sIGNvcHlbMl1dO1xuICBmb3IgKGxldCBpID0gY2hvaWNlcy5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIGNvbnN0IGogPSBzICUgKGkgKyAxKTtcbiAgICBbY2hvaWNlc1tpXSwgY2hvaWNlc1tqXV0gPSBbY2hvaWNlc1tqXSwgY2hvaWNlc1tpXV07XG4gIH1cbiAgcmV0dXJuIGNob2ljZXM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTcGVjaW1lbkRlZihpZDogTW9ycGhvbG9neUlkKTogU3BlY2ltZW5EZWZpbml0aW9uIHtcbiAgcmV0dXJuIFNQRUNJTUVOX0RFRlMuZmluZCgoZCkgPT4gZC5pZCA9PT0gaWQpIHx8IFNQRUNJTUVOX0RFRlNbMF07XG59XG4iLCAiaW1wb3J0IHsgTW9ycGhvbG9neUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gZHJhd01vcnBob2xvZ3lGcmFtZShcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIGlkOiBNb3JwaG9sb2d5SWQsXG4gIHc6IG51bWJlcixcbiAgaDogbnVtYmVyLFxuICB0OiBudW1iZXJcbik6IHZvaWQge1xuICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIC8vIERhcmsgb3B0aWNhbCBsZW5zIGJhY2tkcm9wIHdpdGggc3VidGxlIHJldGljbGUgcmluZ3NcbiAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC40NSwgaCAqIDAuNDIsIHcgKiAwLjA1LCB3ICogMC41LCBoICogMC41LCB3ICogMC41NSk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGQzZDRhJyk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICcjMDcyMjJiJyk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDMxMjE4Jyk7XG4gIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgLy8gU3VidGxlIG1pY3Jvc2NvcGUgZ3JpZCByaW5nc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg5NCwgMjM0LCAyMTIsIDAuMTQpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4LmFyYyh3IC8gMiwgaCAvIDIsIHcgKiAwLjM2LCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5zdHJva2UoKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKHcgKiAwLjEyLCBoIC8gMik7XG4gIGN0eC5saW5lVG8odyAqIDAuODgsIGggLyAyKTtcbiAgY3R4Lm1vdmVUbyh3IC8gMiwgaCAqIDAuMTIpO1xuICBjdHgubGluZVRvKHcgLyAyLCBoICogMC44OCk7XG4gIGN0eC5zdHJva2UoKTtcblxuICBjdHguc2F2ZSgpO1xuICBjdHgudHJhbnNsYXRlKHcgLyAyLCBoIC8gMik7XG4gIGNvbnN0IHNjYWxlID0gTWF0aC5taW4odywgaCkgLyAyMTA7XG4gIGN0eC5zY2FsZShzY2FsZSwgc2NhbGUpO1xuXG4gIGNvbnN0IHB1bHNlID0gTWF0aC5zaW4odCAqIDMuMCkgKiAwLjUgKyAwLjU7XG5cbiAgc3dpdGNoIChpZCkge1xuICAgIGNhc2UgJ3RydWVfaHlwaGFlJzoge1xuICAgICAgLy8gU21vb3RoIHBhcmFsbGVsIHdhbGxzIGVtZXJnaW5nIGZyb20geWVhc3QgY2VsbFxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZjdkYTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE0O1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtNjAsIDQyKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0xMCwgNiwgNjIsIC00OCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZDFkYyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gODtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUGFyYWxsZWwgc2lkZSBicmFuY2hcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmY3ZGEwJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTgsIDQpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMTgsIC0xNCwgNTAsIC02KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZkMWRjJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA2O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBPcmlnaW4geWVhc3QgY2VsbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmY2Yjc4JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKC02MiwgNDQsIDE1LCAxMiwgLTAuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3BzZXVkb2h5cGhhZSc6IHtcbiAgICAgIC8vIFNhdXNhZ2UtbGlrZSBwaW5jaGVkIGNoYWluc1xuICAgICAgY29uc3QgcHRzID0gW1xuICAgICAgICBbLTYyLCA0NiwgLTAuNiwgMTcsIDEwXSxcbiAgICAgICAgWy0zNCwgMjQsIC0wLjYsIDE3LCAxMF0sXG4gICAgICAgIFstNiwgMiwgLTAuNiwgMTcsIDEwXSxcbiAgICAgICAgWzIyLCAtMjAsIC0wLjYsIDE2LCA5XSxcbiAgICAgICAgWzQ4LCAtNDIsIC0wLjYsIDE1LCA5XSxcbiAgICAgICAgWy00LCAyNCwgMC41LCAxNCwgOF0sXG4gICAgICAgIFsyMCwgNDAsIDAuNSwgMTMsIDhdLFxuICAgICAgXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IFt4LCB5LCBhbmcsIHJ4LCByeV0gPSBwdHNbaV07XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC50cmFuc2xhdGUoeCwgeSk7XG4gICAgICAgIGN0eC5yb3RhdGUoYW5nKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGkgJSAyID09PSAwID8gJyNmZmExNTQnIDogJyNmZmJlNzYnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZjBkNic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKDAsIDAsIHJ4ICsgTWF0aC5zaW4odCAqIDQgKyBpKSAqIDAuNiwgcnksIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnc2VwdGF0ZWRfaHlwaGFlJzoge1xuICAgICAgLy8gQ3Jpc3AgNDUtZGVncmVlIGJyYW5jaGluZyArIGJyaWdodCBzZXB0YSBjcm9zcy13YWxsc1xuICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgY29uc3QgZHJhd1R1YmUgPSAoeDE6IG51bWJlciwgeTE6IG51bWJlciwgeDI6IG51bWJlciwgeTI6IG51bWJlciwgbHc6IG51bWJlcikgPT4ge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzI0YzRiOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBsdztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHgxLCB5MSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDIsIHkyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2E3ZmZmNyc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBsdyAqIDAuNTU7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH07XG4gICAgICBkcmF3VHViZSgtNjQsIDUyLCA1NCwgLTQ2LCAxNSk7XG4gICAgICBkcmF3VHViZSgtOCwgNSwgNDIsIDQ0LCAxMyk7XG4gICAgICBkcmF3VHViZSg4LCAtOCwgLTI4LCAtNTYsIDEyKTtcblxuICAgICAgLy8gR2xvd2luZyBzZXB0YSBiYXJzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZTA2Nic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMy4yO1xuICAgICAgY29uc3Qgc2VwdGEgPSBbXG4gICAgICAgIFstNDIsIDM0LCAtMC43XSxcbiAgICAgICAgWy0yMiwgMTcsIC0wLjddLFxuICAgICAgICBbMTQsIC0xMywgLTAuN10sXG4gICAgICAgIFszNCwgLTMwLCAtMC43XSxcbiAgICAgICAgWzE2LCAyNCwgMC43XSxcbiAgICAgICAgWy0xMCwgLTMyLCAtMC45XSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtzeCwgc3ksIGFdIG9mIHNlcHRhKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC50cmFuc2xhdGUoc3gsIHN5KTtcbiAgICAgICAgY3R4LnJvdGF0ZShhICsgTWF0aC5QSSAvIDIpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oLTcsIDApO1xuICAgICAgICBjdHgubGluZVRvKDcsIDApO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdhc2VwdGF0ZV9oeXBoYWUnOiB7XG4gICAgICAvLyBXaWRlIGNvZW5vY3l0aWMgcmliYm9uIHR1YmVzIGF0IDkwLWRlZ3JlZSBicmFuY2hlcywgZmxvYXRpbmcgbnVjbGVpXG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM5YjZiZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtNjYsIDM4KTtcbiAgICAgIGN0eC5saW5lVG8oNjIsIDE2KTtcbiAgICAgIGN0eC5tb3ZlVG8oLTEwLCAyOCk7XG4gICAgICBjdHgubGluZVRvKC0xOCwgLTU4KTtcbiAgICAgIGN0eC5tb3ZlVG8oMjYsIDIyKTtcbiAgICAgIGN0eC5saW5lVG8oMzYsIC00Mik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZDljNGZmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU3RyZWFtaW5nIG51Y2xlaSBpbnNpZGUgY29udGludW91cyBjeXRvcGxhc21cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzU4ZmZjZic7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDk7IGkrKykge1xuICAgICAgICBjb25zdCBueCA9IC01MiArICgoaSAqIDE1ICsgdCAqIDE4KSAlIDEwOCk7XG4gICAgICAgIGNvbnN0IG55ID0gMzUgLSAobnggKyA1MikgKiAwLjE2O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMobngsIG55LCAzLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2FydGhyb2NvbmlkaWEnOiB7XG4gICAgICAvLyBBbHRlcm5hdGluZyBiYXJyZWwtc2hhcGVkIGZyYWdtZW50ZWQgY2VsbHNcbiAgICAgIGZvciAobGV0IGkgPSAtMzsgaSA8PSAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgYnggPSBpICogMjE7XG4gICAgICAgIGNvbnN0IGJ5ID0gLWkgKiAxMCArIE1hdGguc2luKHQgKiAyICsgaSkgKiAxLjU7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC50cmFuc2xhdGUoYngsIGJ5KTtcbiAgICAgICAgY3R4LnJvdGF0ZSgtMC40Mik7XG4gICAgICAgIGlmIChNYXRoLmFicyhpKSAlIDIgPT09IDApIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmJlM2InO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmNWNjJztcbiAgICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgucm91bmRSZWN0KC04LCAtOCwgMTYsIDE2LCA0KTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDIyMCwgMTUwLCAwLjQ1KSc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICAgICAgY3R4LnN0cm9rZVJlY3QoLTcsIC03LCAxNCwgMTQpO1xuICAgICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3BoaWFsb2NvbmlkaWEnOiB7XG4gICAgICAvLyBBc3BlcmdpbGx1cyAvIFBlbmljaWxsaXVtIGNvbmlkaW9waG9yZSBoZWFkICsgcmFkaWF0aW5nIHBoaWFsaWRlIHNwb3JlIGNoYWluc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3M2UyYTcnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCA3NCk7XG4gICAgICBjdHgubGluZVRvKDAsIDYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM0OGM3OGUnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCAyMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgZm9yIChsZXQgYSA9IDA7IGEgPCA5OyBhKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gLU1hdGguUEkgKyAwLjM1ICsgKGEgLyA4KSAqIChNYXRoLlBJIC0gMC43KTtcbiAgICAgICAgY29uc3QgZHggPSBNYXRoLmNvcyhhbmcpO1xuICAgICAgICBjb25zdCBkeSA9IE1hdGguc2luKGFuZyk7XG4gICAgICAgIC8vIFBoaWFsaWRlIGZsYXNrXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2EzZjdiZic7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhkeCAqIDI1LCBkeSAqIDI1LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgLy8gQ2hhaW4gb2YgY29uaWRpYVxuICAgICAgICBmb3IgKGxldCBrID0gMTsgayA8PSA0OyBrKyspIHtcbiAgICAgICAgICBjb25zdCBkaXN0ID0gMzIgKyBrICogOSArIE1hdGguc2luKHQgKiAzICsgayArIGEpICogMS4yO1xuICAgICAgICAgIGN0eC5maWxsU3R5bGUgPSBrICUgMiA9PT0gMCA/ICcjNTBmYTdiJyA6ICcjYjhmZjllJztcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhkeCAqIGRpc3QsIGR5ICogZGlzdCwgNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnYXNjb3Nwb3Jlcyc6IHtcbiAgICAgIC8vIFRyYW5zbHVjZW50IGFzY3VzIHNhYyBjb250YWluaW5nIDggc3BvcmVzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTMwLCAyNTUsIDE3NSwgMC4xOCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3ZWYyNTInO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgucm90YXRlKC0wLjM1KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKDAsIDAsIDcyLCAyNCwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgICAgY29uc3Qgc3ggPSAtNDkgKyBpICogMTQ7XG4gICAgICAgIGNvbnN0IHN5ID0gTWF0aC5zaW4odCAqIDIuNSArIGkpICogMztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkMTY2JztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmY5ZGInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKHN4LCBzeSwgNiwgOCwgMC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdiYXNpZGlvc3BvcmVzJzoge1xuICAgICAgLy8gR2lsbCBzdXJmYWNlICsgY2x1Yi1zaGFwZWQgYmFzaWRpdW0gKyA0IGV4dGVybmFsIGJhc2lkaW9zcG9yZXNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzRhMWQ3OCc7XG4gICAgICBjdHguZmlsbFJlY3QoLTc1LCAzNCwgMTUwLCAyMCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5ZDZiZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtMTIsIDM0KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC0yMCwgLTE0LCAwLCAtMjIpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oMjAsIC0xNCwgMTIsIDM0KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGNvbnN0IHRpcHMgPSBbLTI0LCAtOCwgOCwgMjRdO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlNWNjZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHR4ID0gdGlwc1tpXTtcbiAgICAgICAgY29uc3QgdHkgPSAtNDIgLSAoaSA9PT0gMSB8fCBpID09PSAyID8gNiA6IDApICsgTWF0aC5zaW4odCAqIDMgKyBpKSAqIDI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh0eCAqIDAuNDUsIC0xOCk7XG4gICAgICAgIGN0eC5saW5lVG8odHgsIHR5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzhjZmYyZSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmVsbGlwc2UodHgsIHR5IC0gNywgNywgOSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnc3BvcmFuZ2lvc3BvcmVzJzoge1xuICAgICAgLy8gQWVyaWFsIHN0YWxrICsgYnVsYm91cyBzcG9yYW5naXVtIHNhYyBwYWNrZWQgd2l0aCBhc2V4dWFsIHNwb3Jlc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM3ZGU4ZTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDc0KTtcbiAgICAgIGN0eC5saW5lVG8oMCwgNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3OCwgMjA1LCAxOTYsIDAuMjQpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNGVjZGM0JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIC0xNiwgNDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIENvbHVtZWxsYSBkb21lXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMyZmE4YTAnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCA2LCAxNiwgTWF0aC5QSSwgMCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBQYWNrZWQgc3BvcmFuZ2lvc3BvcmVzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmJlM2InO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSBpICogMi4zOTk5NjtcbiAgICAgICAgY29uc3QgciA9IDEwICsgKGkgLyAxNikgKiAyNDtcbiAgICAgICAgY29uc3Qgc3ggPSBNYXRoLmNvcyhhICsgdCAqIDAuNCkgKiByO1xuICAgICAgICBjb25zdCBzeSA9IC0xNiArIE1hdGguc2luKGEgKyB0ICogMC40KSAqIHI7XG4gICAgICAgIGlmIChzeSA8IDEyKSB7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoc3gsIHN5LCA0LjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjYXNlICdibGFzdG9jb25pZGlhJzoge1xuICAgICAgLy8gTW90aGVyIHllYXN0IGNlbGxzIHBpbmNoaW5nIG91dCBidWRkaW5nIGRhdWdodGVyIGJsYXN0b2NvbmlkaWFcbiAgICAgIGNvbnN0IGRyYXdCdWQgPSAoeDogbnVtYmVyLCB5OiBudW1iZXIsIHI6IG51bWJlciwgYW5nOiBudW1iZXIpID0+IHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnRyYW5zbGF0ZSh4LCB5KTtcbiAgICAgICAgY3R4LnJvdGF0ZShhbmcpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZjcwOTYnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZTVlYyc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmVsbGlwc2UoMCwgMCwgciwgciAqIDEuMjUsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICAvLyBEYXVnaHRlciBidWRcbiAgICAgICAgY29uc3QgYnVkU2NhbGUgPSAwLjQ4ICsgcHVsc2UgKiAwLjA4O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmIzYzYnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKHIgKiAwLjcyLCAtciAqIDAuOTUsIHIgKiBidWRTY2FsZSwgciAqIGJ1ZFNjYWxlICogMS4yLCAwLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfTtcbiAgICAgIGRyYXdCdWQoLTI0LCAxMiwgMjIsIC0wLjMpO1xuICAgICAgZHJhd0J1ZCgyOCwgLTE0LCAxOCwgMC40KTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ2NobGFteWRvY29uaWRpYSc6IHtcbiAgICAgIC8vIEh5cGhhbCBzdHJhbmQgKyB0aGljay13YWxsZWQgc3BoZXJpY2FsIHJlc3RpbmcgY2hsYW15ZG9zcG9yZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmNWIwNDEnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygtNjYsIDQ4KTtcbiAgICAgIGN0eC5saW5lVG8oNCwgLTYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBUaGljayBkb3VibGUtd2FsbGVkIHNwaGVyZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZkMTY2JztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmNWQ2JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA3O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygyMCwgLTE4LCAzMCArIHB1bHNlICogMS41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2M0NzkxMCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygyMCwgLTE4LCAyMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAnenlnb3Nwb3JlJzoge1xuICAgICAgLy8gVHdvIG9wcG9zaW5nIHN1c3BlbnNvciBoeXBoYWUgZnVzaW5nIGludG8gY2VudHJhbCB3YXJ0eSB6eWdvc3BvcmVcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTA4ZTQ1JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxNjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLTc0LCA2KTtcbiAgICAgIGN0eC5saW5lVG8oLTI2LCAwKTtcbiAgICAgIGN0eC5tb3ZlVG8oNzQsIC02KTtcbiAgICAgIGN0eC5saW5lVG8oMjYsIDApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM3YTMzMTknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZjlmNDUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIDMyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBXYXJ0eSBzcGlrZXMgYXJvdW5kIHp5Z29zcG9yZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZiZTNiJztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTI7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKGkgLyAxMikgKiBNYXRoLlBJICogMiArIHQgKiAwLjI1O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoTWF0aC5jb3MoYSkgKiAzMSwgTWF0aC5zaW4oYSkgKiAzMSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgY2FzZSAndHViZXJjdWxhdGVfbWFjcm9jb25pZGlhJzoge1xuICAgICAgLy8gQ29nd2hlZWwtbGlrZSBIaXN0b3BsYXNtYSBtYWNyb2NvbmlkaXVtIHN0dWRkZWQgd2l0aCBmaW5nZXItbGlrZSB0dWJlcmNsZXNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0ZjI3Zic7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2UyZmZkYic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGNvbnN0IHNwaWtlcyA9IDE0O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzcGlrZXM7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKGkgLyBzcGlrZXMpICogTWF0aC5QSSAqIDIgKyB0ICogMC4zO1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHgucm90YXRlKGEpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5yb3VuZFJlY3QoMjQsIC00LjUsIDE4LCA5LCA0KTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCAyOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cblxuICAgIGNhc2UgJ3NwaGVydWxlJzoge1xuICAgICAgLy8gR2lhbnQgdGhpY2std2FsbGVkIENvY2NpZGlvaWRlcyBzcGhlcnVsZSBicmltbWluZyB3aXRoIGVuZG9zcG9yZXNcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5NCwgMjM0LCAyMTIsIDAuMiknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM1ZWVhZDQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIDQ4ICsgcHVsc2UgKiAxLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYmUzYic7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDIyOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IGkgKiAyLjM5OTk2O1xuICAgICAgICBjb25zdCByID0gTWF0aC5zcXJ0KChpICsgMC41KSAvIDIyKSAqIDM3O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoTWF0aC5jb3MoYSArIHQgKiAwLjMpICogciwgTWF0aC5zaW4oYSArIHQgKiAwLjMpICogciwgNS4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBicmVhaztcbiAgICB9XG4gIH1cblxuICBjdHgucmVzdG9yZSgpO1xufVxuIiwgImltcG9ydCB7IGdldENob2ljZXNGb3JTcGVjaW1lbiwgU1BFQ0lNRU5fREVGUyB9IGZyb20gJy4uL2RhdGEvbXljb2xvZ3knO1xuaW1wb3J0IHsgR2FtZVN0YXRlU25hcHNob3QsIE1vcnBob2xvZ3lJZCwgV29ybGRTcGVjaW1lblN0YXRlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgZHJhd01vcnBob2xvZ3lGcmFtZSB9IGZyb20gJy4vTWljcm9zY29wZUNhbnZhcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQoKTogdm9pZDtcbiAgb25SZXN0YXJ0KCk6IHZvaWQ7XG4gIG9uVG9nZ2xlTGVucygpOiB2b2lkO1xuICBvblRvZ2dsZUpvdXJuYWwoKTogdm9pZDtcbiAgb25Ub2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIG9uSW50ZXJhY3QoKTogdm9pZDtcbiAgb25BbnN3ZXJJbnNwZWN0aW9uKGFuc3dlcjogc3RyaW5nKTogdm9pZDtcbiAgb25DbG9zZUluc3BlY3Rpb24oKTogdm9pZDtcbiAgb25DbG9zZUpvdXJuYWwoKTogdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2I6IE92ZXJsYXlDYWxsYmFja3M7XG4gIHByaXZhdGUgam91cm5hbFRhYjogJ215Y29yYWwnIHwgJ3Nwb3JlJyA9ICdteWNvcmFsJztcbiAgcHJpdmF0ZSBhY3RpdmVTY29wZUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVTY29wZU1vcnBoOiBNb3JwaG9sb2d5SWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGlja2VyQ2FudmFzZXM6IEFycmF5PHsgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDsgaWQ6IE1vcnBob2xvZ3lJZCB9PiA9IFtdO1xuICBwcml2YXRlIHRvYXN0TXNnID0gJyc7XG4gIHByaXZhdGUgdG9hc3RUeXBlOiAnaW5mbycgfCAnY3JhYicgfCAnc3VjY2VzcycgPSAnaW5mbyc7XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG4gIHByaXZhdGUgbGFzdFNjcmVlbiA9ICcnO1xuICBwcml2YXRlIGxhc3RNb2RhbEtleSA9ICcnO1xuICBwcml2YXRlIG5ld2x5VW5sb2NrZWRJZDogTW9ycGhvbG9neUlkIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRHluYW1pYyBIVUQgZWxlbWVudCByZWZzIHNvIHdlIGRvbid0IHRocmFzaCBET00gZXZlcnkgZnJhbWVcbiAgcHJpdmF0ZSBodWRQaGFzZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1ZE15Y29yYWxFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodWRTcG9yZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1ZE9iamVjdGl2ZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1ZFdlYXRoZXJFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodWRMZW5zQnRuOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1ZFByb21wdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1ZENvbXBhc3NFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodWRDcm9zc2hhaXJFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBodWRUb2FzdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBjYWxsYmFja3M6IE92ZXJsYXlDYWxsYmFja3MpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1zZzogc3RyaW5nLCB0eXBlOiAnaW5mbycgfCAnY3JhYicgfCAnc3VjY2VzcycgPSAnaW5mbycsIGR1cmF0aW9uID0gMy42KTogdm9pZCB7XG4gICAgdGhpcy50b2FzdE1zZyA9IG1zZztcbiAgICB0aGlzLnRvYXN0VHlwZSA9IHR5cGU7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gZHVyYXRpb247XG4gIH1cblxuICBwdWJsaWMgbWFya05ld1N0aWNrZXIoaWQ6IE1vcnBob2xvZ3lJZCk6IHZvaWQge1xuICAgIHRoaXMubmV3bHlVbmxvY2tlZElkID0gaWQ7XG4gIH1cblxuICBwdWJsaWMgc3luYyhcbiAgICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QsXG4gICAgdW5sb2NrZWRJZHM6IFNldDxNb3JwaG9sb2d5SWQ+LFxuICAgIGluc3BlY3RpbmdTcGVjOiBXb3JsZFNwZWNpbWVuU3RhdGUgfCBudWxsLFxuICAgIHByb21wdEluZm86IHsgdGV4dDogc3RyaW5nOyBsb2NrZWRSYWluOiBib29sZWFuOyB0YXJnZXRSZWFkeTogYm9vbGVhbiB9IHwgbnVsbCxcbiAgICBjb21wYXNzVGV4dDogc3RyaW5nLFxuICAgIGlzTXV0ZWQ6IGJvb2xlYW4sXG4gICAgZHQ6IG51bWJlcixcbiAgICBhbmltVGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnRvYXN0VGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgY29uc3QgbW9kYWxLZXkgPSBgJHtzdGF0ZS5zY3JlZW59fCR7c3RhdGUuam91cm5hbE9wZW4gPyB0aGlzLmpvdXJuYWxUYWIgOiAnJ318JHtpbnNwZWN0aW5nU3BlYyA/IGluc3BlY3RpbmdTcGVjLnVpZCArICc6JyArIGluc3BlY3RpbmdTcGVjLnF1ZXN0aW9uSW5kZXggOiAnJ31gO1xuXG4gICAgaWYgKG1vZGFsS2V5ICE9PSB0aGlzLmxhc3RNb2RhbEtleSB8fCBzdGF0ZS5zY3JlZW4gIT09IHRoaXMubGFzdFNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0TW9kYWxLZXkgPSBtb2RhbEtleTtcbiAgICAgIHRoaXMubGFzdFNjcmVlbiA9IHN0YXRlLnNjcmVlbjtcbiAgICAgIHRoaXMucmVuZGVyU3RydWN0dXJlKHN0YXRlLCB1bmxvY2tlZElkcywgaW5zcGVjdGluZ1NwZWMsIGlzTXV0ZWQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBsaXZlIEhVRCB2YWx1ZXMgd2l0aG91dCByZWJ1aWxkaW5nIERPTVxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHRoaXMuaHVkUGhhc2VFbCkge1xuICAgICAgICB0aGlzLmh1ZFBoYXNlRWwudGV4dENvbnRlbnQgPVxuICAgICAgICAgIHN0YXRlLnBoYXNlID09PSAxXG4gICAgICAgICAgICA/ICdQaGFzZSAxOiBTbm9ya2VsIFJlZWYnXG4gICAgICAgICAgICA6IHN0YXRlLnBoYXNlID09PSAyXG4gICAgICAgICAgICAgID8gJ1BoYXNlIDI6IEp1bmdsZSBTcG9yZXMnXG4gICAgICAgICAgICAgIDogJ1BoYXNlIDM6IEVzY2FwZSBCYWxsb29uISc7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5odWRNeWNvcmFsRWwpIHtcbiAgICAgICAgdGhpcy5odWRNeWNvcmFsRWwudGV4dENvbnRlbnQgPSBgTXljb3JhbCAke3N0YXRlLm15Y29yYWxGb3VuZH0vJHtzdGF0ZS5teWNvcmFsVG90YWx9YDtcbiAgICAgICAgdGhpcy5odWRNeWNvcmFsRWwuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHN0YXRlLm15Y29yYWxGb3VuZCA+PSBzdGF0ZS5teWNvcmFsVG90YWwpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaHVkU3BvcmVFbCkge1xuICAgICAgICB0aGlzLmh1ZFNwb3JlRWwudGV4dENvbnRlbnQgPSBgU3BvcmVzICR7c3RhdGUuc3BvcmVzRm91bmR9LyR7c3RhdGUuc3BvcmVzUmVxdWlyZWR9YDtcbiAgICAgICAgdGhpcy5odWRTcG9yZUVsLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBzdGF0ZS5zcG9yZXNGb3VuZCA+PSBzdGF0ZS5zcG9yZXNSZXF1aXJlZCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5odWRPYmplY3RpdmVFbCkge1xuICAgICAgICBpZiAoc3RhdGUucGhhc2UgPT09IDEpIHtcbiAgICAgICAgICB0aGlzLmh1ZE9iamVjdGl2ZUVsLmlubmVySFRNTCA9XG4gICAgICAgICAgICAnU3dpbSBpbnRvIHRoZSA8c3Ryb25nPnR1cnF1b2lzZSBsYWdvb248L3N0cm9uZz4gJmFtcDsgaW5zcGVjdCA8c3Ryb25nPjQgTXljb3JhbDwvc3Ryb25nPiB3aXRoIHlvdXIgbGVucyc7XG4gICAgICAgIH0gZWxzZSBpZiAoc3RhdGUucGhhc2UgPT09IDIpIHtcbiAgICAgICAgICB0aGlzLmh1ZE9iamVjdGl2ZUVsLmlubmVySFRNTCA9XG4gICAgICAgICAgICAnRXhwbG9yZSB0aGUgPHN0cm9uZz5qdW5nbGUgJmFtcDsgYmx1ZmZzPC9zdHJvbmc+IHRvIGlkZW50aWZ5IDxzdHJvbmc+OCBmdW5nYWwgc3BvcmVzPC9zdHJvbmc+IChSYWluIHJldmVhbHMgaGlkZGVuIG9uZXMhKSc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5odWRPYmplY3RpdmVFbC5pbm5lckhUTUwgPVxuICAgICAgICAgICAgJzxzdHJvbmc+QmFsbG9vbiBVbmxvY2tlZCE8L3N0cm9uZz4gSGVhZCB0byB0aGUgPHN0cm9uZz5wdXJwbGUgbXVzaHJvb20gYmFsbG9vbjwvc3Ryb25nPiBvbiB0aGUgY2xpZmZzaWRlIHBhZCEnO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5odWRXZWF0aGVyRWwpIHtcbiAgICAgICAgdGhpcy5odWRXZWF0aGVyRWwuY2xhc3NMaXN0LnRvZ2dsZSgncmFpbicsIHN0YXRlLnJhaW5BY3RpdmUpO1xuICAgICAgICB0aGlzLmh1ZFdlYXRoZXJFbC50ZXh0Q29udGVudCA9IHN0YXRlLnJhaW5BY3RpdmVcbiAgICAgICAgICA/IGBUcm9waWNhbCBSYWluIFNob3dlciAoJHtNYXRoLmNlaWwoc3RhdGUucmFpbkNvdW50ZG93bil9cykgXHUyMDE0IEhpZGRlbiBzcG9yZXMgc3Byb3V0ZWQhYFxuICAgICAgICAgIDogYFN1bm55IENvdmUgKE5leHQgcmFpbiBpbiAke01hdGguY2VpbChzdGF0ZS5yYWluQ291bnRkb3duKX1zKWA7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5odWRMZW5zQnRuKSB7XG4gICAgICAgIHRoaXMuaHVkTGVuc0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5sZW5zQWN0aXZlKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmh1ZENyb3NzaGFpckVsKSB7XG4gICAgICAgIHRoaXMuaHVkQ3Jvc3NoYWlyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgQm9vbGVhbihwcm9tcHRJbmZvPy50YXJnZXRSZWFkeSkpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaHVkUHJvbXB0RWwpIHtcbiAgICAgICAgaWYgKHByb21wdEluZm8gJiYgIWluc3BlY3RpbmdTcGVjICYmICFzdGF0ZS5qb3VybmFsT3Blbikge1xuICAgICAgICAgIHRoaXMuaHVkUHJvbXB0RWwuc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICAgICAgdGhpcy5odWRQcm9tcHRFbC50ZXh0Q29udGVudCA9IHByb21wdEluZm8udGV4dDtcbiAgICAgICAgICB0aGlzLmh1ZFByb21wdEVsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZC1yYWluJywgcHJvbXB0SW5mby5sb2NrZWRSYWluKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmh1ZFByb21wdEVsLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmh1ZENvbXBhc3NFbCkge1xuICAgICAgICB0aGlzLmh1ZENvbXBhc3NFbC50ZXh0Q29udGVudCA9IGNvbXBhc3NUZXh0O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaHVkVG9hc3RFbCkge1xuICAgICAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCAmJiB0aGlzLnRvYXN0TXNnKSB7XG4gICAgICAgICAgdGhpcy5odWRUb2FzdEVsLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgICAgIHRoaXMuaHVkVG9hc3RFbC50ZXh0Q29udGVudCA9IHRoaXMudG9hc3RNc2c7XG4gICAgICAgICAgdGhpcy5odWRUb2FzdEVsLmNsYXNzTmFtZSA9IGB0b2FzdC1iYW5uZXIgJHt0aGlzLnRvYXN0VHlwZX1gO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuaHVkVG9hc3RFbC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSBNaWNyb3Njb3BlIGNhbnZhcyAmIFN0aWNrZXIgQm9vayBjYW52YXNlc1xuICAgIGlmICh0aGlzLmFjdGl2ZVNjb3BlQ2FudmFzICYmIHRoaXMuYWN0aXZlU2NvcGVNb3JwaCkge1xuICAgICAgY29uc3QgY3R4ID0gdGhpcy5hY3RpdmVTY29wZUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgICAgaWYgKGN0eCkge1xuICAgICAgICBkcmF3TW9ycGhvbG9neUZyYW1lKFxuICAgICAgICAgIGN0eCxcbiAgICAgICAgICB0aGlzLmFjdGl2ZVNjb3BlTW9ycGgsXG4gICAgICAgICAgdGhpcy5hY3RpdmVTY29wZUNhbnZhcy53aWR0aCxcbiAgICAgICAgICB0aGlzLmFjdGl2ZVNjb3BlQ2FudmFzLmhlaWdodCxcbiAgICAgICAgICBhbmltVGltZVxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5zdGlja2VyQ2FudmFzZXMpIHtcbiAgICAgIGNvbnN0IGN0eCA9IGl0ZW0uY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgICBpZiAoY3R4KSB7XG4gICAgICAgIGRyYXdNb3JwaG9sb2d5RnJhbWUoY3R4LCBpdGVtLmlkLCBpdGVtLmNhbnZhcy53aWR0aCwgaXRlbS5jYW52YXMuaGVpZ2h0LCBhbmltVGltZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdHJ1Y3R1cmUoXG4gICAgc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90LFxuICAgIHVubG9ja2VkSWRzOiBTZXQ8TW9ycGhvbG9neUlkPixcbiAgICBpbnNwZWN0aW5nU3BlYzogV29ybGRTcGVjaW1lblN0YXRlIHwgbnVsbCxcbiAgICBpc011dGVkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmFjdGl2ZVNjb3BlQ2FudmFzID0gbnVsbDtcbiAgICB0aGlzLmFjdGl2ZVNjb3BlTW9ycGggPSBudWxsO1xuICAgIHRoaXMuc3RpY2tlckNhbnZhc2VzID0gW107XG4gICAgdGhpcy5odWRQaGFzZUVsID0gbnVsbDtcbiAgICB0aGlzLmh1ZE15Y29yYWxFbCA9IG51bGw7XG4gICAgdGhpcy5odWRTcG9yZUVsID0gbnVsbDtcbiAgICB0aGlzLmh1ZE9iamVjdGl2ZUVsID0gbnVsbDtcbiAgICB0aGlzLmh1ZFdlYXRoZXJFbCA9IG51bGw7XG4gICAgdGhpcy5odWRMZW5zQnRuID0gbnVsbDtcbiAgICB0aGlzLmh1ZFByb21wdEVsID0gbnVsbDtcbiAgICB0aGlzLmh1ZENvbXBhc3NFbCA9IG51bGw7XG4gICAgdGhpcy5odWRDcm9zc2hhaXJFbCA9IG51bGw7XG4gICAgdGhpcy5odWRUb2FzdEVsID0gbnVsbDtcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHdyYXAuY2xhc3NOYW1lID0gJ3RpdGxlLW92ZXJsYXknO1xuICAgICAgd3JhcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1iYWRnZVwiPjNEIE1lZGljYWwgTXljb2xvZ3kgRXNjYXBlPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPk15Y29yYWwgPHNwYW4+UGFyYWRpc2U8L3NwYW4+PC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiPlxuICAgICAgICAgICAgU25vcmtlbCB0aGUgYmlvbHVtaW5lc2NlbnQgdHVycXVvaXNlIHJlZWYgYW5kIHRyZWsgdGhlIGx1c2ggY292ZSBqdW5nbGUgdG8gY2xhc3NpZnkgZGlzZ3Vpc2VkIGZ1bmdhbCBtb3JwaG9sb2dpZXMsIGZpbGwgeW91ciBGaWVsZCBKb3VybmFsLCBhbmQgbGF1bmNoIHRoZSBnaWFudCBtdXNocm9vbSBob3QtYWlyIGJhbGxvb24hXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1zdGVwc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcGlsbFwiPjxzdHJvbmc+MS4gU25vcmtlbCBSZWVmPC9zdHJvbmc+U3BvdCA0IE15Y29yYWwgaHlwaGFlIGRpc2d1aXNlZCBhbW9uZyBzZWEgZmFuczwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0ZXAtcGlsbFwiPjxzdHJvbmc+Mi4gSnVuZ2xlIFNwb3Jlczwvc3Ryb25nPkh1bnQgc3BvcmVzIGluIGZvbGlhZ2UgJmFtcDsgdHJvcGljYWwgcmFpbiBzaG93ZXJzPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcC1waWxsXCI+PHN0cm9uZz4zLiBCYWxsb29uIEVzY2FwZTwvc3Ryb25nPkluc3BlY3Qgd2l0aCB5b3VyIGxlbnMgJmFtcDsgZG9kZ2UgY2hlZWt5IGNyYWJzPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cInN0YXJ0LWJ0blwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5QbGF5IEdhbWU8L2J1dHRvbj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY29udHJvbHMtbm90ZVwiPlxuICAgICAgICAgICAgV0FTRCBNb3ZlICZidWxsOyBTcGFjZS9TaGlmdCBTd2ltIFVwL0Rvd24gJmJ1bGw7IE1vdXNlIExvb2sgJmJ1bGw7IEUgLyBDbGljayBJbnNwZWN0ICZidWxsOyBGIExlbnMgJmJ1bGw7IEogSm91cm5hbFxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgICB3cmFwLnF1ZXJ5U2VsZWN0b3IoJyNzdGFydC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNiLm9uU3RhcnQoKTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHN0YXRlLmVsYXBzZWRTZWNvbmRzIC8gNjApO1xuICAgICAgY29uc3Qgc2VjcyA9IE1hdGguZmxvb3Ioc3RhdGUuZWxhcHNlZFNlY29uZHMgJSA2MCk7XG4gICAgICBjb25zdCB0aW1lU3RyID0gYCR7bWluc306JHtzZWNzLnRvU3RyaW5nKCkucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgd3JhcC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuICAgICAgd3JhcC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2aWN0b3J5LXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhZGdlXCI+SXNsYW5kIEVzY2FwZSBDb21wbGV0ZSE8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJ0aXRsZS1oZWFkaW5nXCIgc3R5bGU9XCJmb250LXNpemU6MzhweFwiPlNreXdhcmQgPHNwYW4+TXljb2xvZ2lzdCE8L3NwYW4+PC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxMHB4XCI+XG4gICAgICAgICAgICBZb3VyIGdpYW50IGJpb2x1bWluZXNjZW50IG11c2hyb29tIGJhbGxvb24gaGFzIGxpZnRlZCBvZmYgYWJvdmUgdGhlIHN1bi1ibGVhY2hlZCBjb2FzdGFsIGJsdWZmcyEgRXZlcnkgaHlwaGEgYW5kIGZ1bmdhbCBzcG9yZSBpcyBzYWZlbHkgbG9nZ2VkIGluIHlvdXIgRmllbGQgSm91cm5hbC5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZpY3Rvcnktc3RhdHNcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxkaXYgY2xhc3M9XCJ2YWxcIj4ke3N0YXRlLnNjb3JlfTwvZGl2PjxkaXYgY2xhc3M9XCJsYmxcIj5GaWVsZCBTY29yZTwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInZhbFwiPiR7dW5sb2NrZWRJZHMuc2l6ZX0vJHtTUEVDSU1FTl9ERUZTLmxlbmd0aH08L2Rpdj48ZGl2IGNsYXNzPVwibGJsXCI+U3RpY2tlcnMgTG9nZ2VkPC9kaXY+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwidmFsXCI+JHt0aW1lU3RyfTwvZGl2PjxkaXYgY2xhc3M9XCJsYmxcIj5Fc2NhcGUgVGltZTwvZGl2PjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJyZXN0YXJ0LWJ0blwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5FeHBsb3JlIENvdmUgQWdhaW48L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5yb290LmFwcGVuZENoaWxkKHdyYXApO1xuICAgICAgd3JhcC5xdWVyeVNlbGVjdG9yKCcjcmVzdGFydC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNiLm9uUmVzdGFydCgpO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGxheWluZyBIVURcbiAgICBjb25zdCB0b3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0b3AuY2xhc3NOYW1lID0gJ2h1ZC10b3AnO1xuICAgIHRvcC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNhcmQgaHVkLXByb2dyZXNzXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGhhc2UtdGl0bGVcIiBpZD1cImh1ZC1waGFzZVwiPlBoYXNlIDE6IFNub3JrZWwgUmVlZjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNvdW50ZXJzXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtY291bnRlci1iYWRnZVwiIGlkPVwiaHVkLW15Y29yYWxcIj5NeWNvcmFsIDAvNDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1jb3VudGVyLWJhZGdlXCIgaWQ9XCJodWQtc3BvcmVzXCI+U3BvcmVzIDAvODwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtY2VudGVyLWJhbm5lclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwib2JqZWN0aXZlLXBpbGxcIiBpZD1cImh1ZC1vYmpcIj5Td2ltIGludG8gdGhlIGxhZ29vbiAmYW1wOyBpbnNwZWN0IE15Y29yYWw8L2Rpdj5cbiAgICAgICAgPGRpdj48c3BhbiBjbGFzcz1cIndlYXRoZXItY2hpcFwiIGlkPVwiaHVkLXdlYXRoZXJcIj5TdW5ueSBDb3ZlPC9zcGFuPjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLWFjdGlvbnNcIj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1sZW5zXCI+TGVucyAoRik8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1qb3VybmFsXCI+Sm91cm5hbCAoSik8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1idG5cIiBpZD1cImJ0bi1tdXRlXCI+JHtpc011dGVkID8gJ1NvdW5kIE9mZicgOiAnU291bmQgT24nfTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodG9wKTtcblxuICAgIHRoaXMuaHVkUGhhc2VFbCA9IHRvcC5xdWVyeVNlbGVjdG9yKCcjaHVkLXBoYXNlJyk7XG4gICAgdGhpcy5odWRNeWNvcmFsRWwgPSB0b3AucXVlcnlTZWxlY3RvcignI2h1ZC1teWNvcmFsJyk7XG4gICAgdGhpcy5odWRTcG9yZUVsID0gdG9wLnF1ZXJ5U2VsZWN0b3IoJyNodWQtc3BvcmVzJyk7XG4gICAgdGhpcy5odWRPYmplY3RpdmVFbCA9IHRvcC5xdWVyeVNlbGVjdG9yKCcjaHVkLW9iaicpO1xuICAgIHRoaXMuaHVkV2VhdGhlckVsID0gdG9wLnF1ZXJ5U2VsZWN0b3IoJyNodWQtd2VhdGhlcicpO1xuICAgIHRoaXMuaHVkTGVuc0J0biA9IHRvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLWxlbnMnKTtcblxuICAgIHRvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLWxlbnMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuY2Iub25Ub2dnbGVMZW5zKCk7XG4gICAgfSk7XG4gICAgdG9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tam91cm5hbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYi5vblRvZ2dsZUpvdXJuYWwoKTtcbiAgICB9KTtcbiAgICBjb25zdCBtdXRlQnRuID0gdG9wLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpO1xuICAgIG11dGVCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBjb25zdCBtID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIGlmIChtdXRlQnRuKSBtdXRlQnRuLnRleHRDb250ZW50ID0gbSA/ICdTb3VuZCBPZmYnIDogJ1NvdW5kIE9uJztcbiAgICB9KTtcblxuICAgIGNvbnN0IHRvYXN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdG9hc3QuY2xhc3NOYW1lID0gJ3RvYXN0LWJhbm5lcic7XG4gICAgdG9hc3Quc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodG9hc3QpO1xuICAgIHRoaXMuaHVkVG9hc3RFbCA9IHRvYXN0O1xuXG4gICAgY29uc3QgY3Jvc3NoYWlyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgY3Jvc3NoYWlyLmNsYXNzTmFtZSA9ICdjcm9zc2hhaXInO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChjcm9zc2hhaXIpO1xuICAgIHRoaXMuaHVkQ3Jvc3NoYWlyRWwgPSBjcm9zc2hhaXI7XG5cbiAgICBjb25zdCBib3R0b20gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib3R0b20uY2xhc3NOYW1lID0gJ2h1ZC1ib3R0b20nO1xuICAgIGJvdHRvbS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaW50ZXJhY3QtcHJvbXB0XCIgaWQ9XCJodWQtcHJvbXB0XCIgc3R5bGU9XCJkaXNwbGF5Om5vbmVcIj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb21wYXNzLXN0cmlwXCIgaWQ9XCJodWQtY29tcGFzc1wiPlNjYW5uaW5nIGNvdmUuLi48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChib3R0b20pO1xuICAgIHRoaXMuaHVkUHJvbXB0RWwgPSBib3R0b20ucXVlcnlTZWxlY3RvcignI2h1ZC1wcm9tcHQnKTtcbiAgICB0aGlzLmh1ZENvbXBhc3NFbCA9IGJvdHRvbS5xdWVyeVNlbGVjdG9yKCcjaHVkLWNvbXBhc3MnKTtcbiAgICB0aGlzLmh1ZFByb21wdEVsPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYi5vbkludGVyYWN0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBJbnNwZWN0aW9uIE1pY3Jvc2NvcGUgTW9kYWxcbiAgICBpZiAoaW5zcGVjdGluZ1NwZWMpIHtcbiAgICAgIGNvbnN0IGRlZiA9IGluc3BlY3RpbmdTcGVjLmRlZjtcbiAgICAgIGNvbnN0IHEgPSBkZWYucXVlc3Rpb25zW2luc3BlY3RpbmdTcGVjLnF1ZXN0aW9uSW5kZXggJSBkZWYucXVlc3Rpb25zLmxlbmd0aF07XG4gICAgICBjb25zdCBjaG9pY2VzID0gZ2V0Q2hvaWNlc0ZvclNwZWNpbWVuKGRlZiwgaW5zcGVjdGluZ1NwZWMuc3RvbGVuQnlDcmFiQ291bnQgKyBpbnNwZWN0aW5nU3BlYy5xdWVzdGlvbkluZGV4ICogNyk7XG5cbiAgICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBtb2RhbC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuICAgICAgbW9kYWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29wZS1mcmFtZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3BlLXJpbmdcIj48Y2FudmFzIGlkPVwic2NvcGUtY2FudmFzXCIgd2lkdGg9XCIyMTBcIiBoZWlnaHQ9XCIyMTBcIj48L2NhbnZhcz48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29wZS1jYXB0aW9uXCI+NDAweCBCaW9sdW1pbmVzY2VudCBMZW5zIFZpZXc8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicXVpei1jb2xcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicXVpei10YWdcIj4ke2RlZi5raW5kID09PSAnbXljb3JhbCcgPyAnUmVlZiBNeWNvcmFsIE1vcnBob2xvZ3knIDogJ0p1bmdsZSBTcG9yZSBNb3JwaG9sb2d5J308L3NwYW4+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJxdWl6LXF1ZXN0aW9uXCI+JHtxLnByb21wdH08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJxdWl6LWhpbnRcIj48c3Ryb25nPkxlbnMgQ2x1ZTo8L3N0cm9uZz4gJHtkZWYubWljcm9IaW50fTwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJxdWl6LW9wdGlvbnNcIj5cbiAgICAgICAgICAgICAgJHtjaG9pY2VzXG4gICAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAgIChjKSA9PlxuICAgICAgICAgICAgICAgICAgICBgPGJ1dHRvbiBjbGFzcz1cInF1aXotb3B0aW9uLWJ0blwiIGRhdGEtYW5zPVwiJHtjfVwiPiR7Y308L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInF1aXotY2xvc2Utcm93XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJjbG9zZS1pbnNwZWN0XCI+U3RlcCBCYWNrIChFc2MpPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy5yb290LmFwcGVuZENoaWxkKG1vZGFsKTtcblxuICAgICAgdGhpcy5hY3RpdmVTY29wZUNhbnZhcyA9IG1vZGFsLnF1ZXJ5U2VsZWN0b3IoJyNzY29wZS1jYW52YXMnKTtcbiAgICAgIHRoaXMuYWN0aXZlU2NvcGVNb3JwaCA9IGRlZi5pZDtcblxuICAgICAgbW9kYWwucXVlcnlTZWxlY3RvckFsbCgnLnF1aXotb3B0aW9uLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgICAgY29uc3QgYW5zID0gKGJ0biBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC5hbnMgfHwgJyc7XG4gICAgICAgICAgdGhpcy5jYi5vbkFuc3dlckluc3BlY3Rpb24oYW5zKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICAgIG1vZGFsLnF1ZXJ5U2VsZWN0b3IoJyNjbG9zZS1pbnNwZWN0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5jYi5vbkNsb3NlSW5zcGVjdGlvbigpO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRmllbGQgSm91cm5hbCBTdGlja2VyIEJvb2sgTW9kYWxcbiAgICBpZiAoc3RhdGUuam91cm5hbE9wZW4pIHtcbiAgICAgIGNvbnN0IGZpbHRlcmVkID0gU1BFQ0lNRU5fREVGUy5maWx0ZXIoKGQpID0+IGQua2luZCA9PT0gdGhpcy5qb3VybmFsVGFiKTtcbiAgICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBtb2RhbC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuICAgICAgbW9kYWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiam91cm5hbC1ib29rXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImpvdXJuYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJqb3VybmFsLXRpdGxlXCI+RmllbGQgSm91cm5hbCBTdGlja2VyIEJvb2sgKCR7dW5sb2NrZWRJZHMuc2l6ZX0vJHtTUEVDSU1FTl9ERUZTLmxlbmd0aH0pPC9oMj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJqb3VybmFsLXRhYnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImpvdXJuYWwtdGFiICR7dGhpcy5qb3VybmFsVGFiID09PSAnbXljb3JhbCcgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtdGFiPVwibXljb3JhbFwiPlJlZWYgTXljb3JhbCAoNCk8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImpvdXJuYWwtdGFiICR7dGhpcy5qb3VybmFsVGFiID09PSAnc3BvcmUnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXRhYj1cInNwb3JlXCI+SnVuZ2xlIFNwb3JlcyAoMTApPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgaWQ9XCJjbG9zZS1qb3VybmFsXCI+Q2xvc2UgKEopPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImpvdXJuYWwtZ3JpZFwiIGlkPVwiam91cm5hbC1ncmlkXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChtb2RhbCk7XG5cbiAgICAgIGNvbnN0IGdyaWQgPSBtb2RhbC5xdWVyeVNlbGVjdG9yKCcjam91cm5hbC1ncmlkJykhO1xuICAgICAgZm9yIChjb25zdCBkZWYgb2YgZmlsdGVyZWQpIHtcbiAgICAgICAgY29uc3QgaXNVbmxvY2tlZCA9IHVubG9ja2VkSWRzLmhhcyhkZWYuaWQpO1xuICAgICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHN0aWNrZXItY2FyZCAke2lzVW5sb2NrZWQgPyAndW5sb2NrZWQnIDogJyd9ICR7dGhpcy5uZXdseVVubG9ja2VkSWQgPT09IGRlZi5pZCA/ICduZXctcG9wJyA6ICcnfWA7XG4gICAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGlja2VyLXRodW1iICR7aXNVbmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9XCI+XG4gICAgICAgICAgICA8Y2FudmFzIHdpZHRoPVwiNzhcIiBoZWlnaHQ9XCI3OFwiPjwvY2FudmFzPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGlja2VyLW5hbWVcIj4ke2lzVW5sb2NrZWQgPyBkZWYubmFtZSA6ICc/Pz8gVW5kaXNjb3ZlcmVkJ308L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RpY2tlci1ub3RlXCI+JHtpc1VubG9ja2VkID8gZGVmLnN1bW1hcnkgOiBkZWYucmVxdWlyZXNSYWluID8gJ1Nwcm91dHMgZHVyaW5nIHRyb3BpY2FsIHJhaW4gc2hvd2Vycy4nIDogJ0luc3BlY3Qgd2l0aCB5b3VyIE1hZ25pZnlpbmcgTGVucy4nfTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBjb25zdCBjYW52YXMgPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoJ2NhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgICAgICB0aGlzLnN0aWNrZXJDYW52YXNlcy5wdXNoKHsgY2FudmFzLCBpZDogZGVmLmlkIH0pO1xuICAgICAgICBncmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgfVxuXG4gICAgICBtb2RhbC5xdWVyeVNlbGVjdG9yQWxsKCcuam91cm5hbC10YWInKS5mb3JFYWNoKCh0YWJCdG4pID0+IHtcbiAgICAgICAgdGFiQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIHRoaXMuam91cm5hbFRhYiA9ICh0YWJCdG4gYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQudGFiID09PSAnc3BvcmUnID8gJ3Nwb3JlJyA6ICdteWNvcmFsJztcbiAgICAgICAgICB0aGlzLmxhc3RNb2RhbEtleSA9ICcnO1xuICAgICAgICAgIHRoaXMucmVuZGVyU3RydWN0dXJlKHN0YXRlLCB1bmxvY2tlZElkcywgaW5zcGVjdGluZ1NwZWMsIGlzTXV0ZWQpO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgICAgbW9kYWwucXVlcnlTZWxlY3RvcignI2Nsb3NlLWpvdXJuYWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmNiLm9uQ2xvc2VKb3VybmFsKCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBtZXJnZVZlcnRpY2VzIH0gZnJvbSAndGhyZWUvYWRkb25zL3V0aWxzL0J1ZmZlckdlb21ldHJ5VXRpbHMuanMnO1xuXG5leHBvcnQgY29uc3QgQkFMTE9PTl9QQUQgPSB7IHg6IDIwLCB6OiAtMiwgeTogMy4yLCByYWRpdXM6IDUuMiB9O1xuZXhwb3J0IGNvbnN0IFJBSU5fRFJVTV9QT1MgPSB7IHg6IC0xNi41LCB6OiAtNi4wIH07XG5leHBvcnQgY29uc3QgV0FURVJfTEVWRUwgPSAwLjA7XG5cbi8vIEthcnN0IG1vbm9saXRocyAmIGNvYXN0YWwgYmx1ZmZzIGZyYW1pbmcgdGhlIGNvdmUgJiBob3Jpem9uOiBbeCwgeiwgcngsIHJ5LCByel1cbmV4cG9ydCBjb25zdCBLQVJTVF9GT1JNQVRJT05TOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWy0yNiwgNDIsIDcuNSwgMTksIDYuNV0sXG4gIFsyNywgNDUsIDguMiwgMjIsIDcuMl0sXG4gIFstNDIsIDE2LCA4LjUsIDIxLCAxMF0sXG4gIFs0MiwgMTgsIDkuMCwgMjMsIDExXSxcbiAgWy00NCwgLTE0LCAxMC41LCAyNSwgMTJdLFxuICBbNDQsIC0xMiwgMTAuNSwgMjQsIDEyXSxcbiAgWy0yNCwgLTQ1LCAxMiwgMjYsIDldLFxuICBbMCwgLTQ4LCAxNCwgMjgsIDEwXSxcbiAgWzI2LCAtNDQsIDEyLCAyNSwgOV0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hvcmVsaW5lWih4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gNi4wICsgMC4wMDc1ICogeCAqIHg7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRUZXJyYWluSGVpZ2h0KHg6IG51bWJlciwgejogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3Qgc2hvcmVaID0gZ2V0U2hvcmVsaW5lWih4KTtcbiAgY29uc3QgZGlzdEZyb21TaG9yZSA9IHogLSBzaG9yZVo7IC8vICsgaXMgdG93YXJkIHNlYSwgLSBpcyBpbmxhbmRcblxuICBsZXQgaCA9IDA7XG4gIGlmIChkaXN0RnJvbVNob3JlID49IDApIHtcbiAgICAvLyBVbmRlcndhdGVyIGxhZ29vbiBzZWFiZWQgc2xvcGluZyBzbW9vdGhseSB0byB+IC00LjFtXG4gICAgY29uc3QgdCA9IE1hdGgubWluKDEsIGRpc3RGcm9tU2hvcmUgLyAyNik7XG4gICAgaCA9IC00LjEgKiBNYXRoLnNpbih0ICogTWF0aC5QSSAqIDAuNSk7XG4gIH0gZWxzZSB7XG4gICAgLy8gQmVhY2ggcmlzaW5nIHNtb290aGx5IGludG8gbHVzaCBqdW5nbGUgKG1hdGNoZWQgc2xvcGUgYXQgc2hvcmVsaW5lKVxuICAgIGNvbnN0IGlubGFuZCA9IC1kaXN0RnJvbVNob3JlO1xuICAgIGNvbnN0IGJlYWNoID0gMi42ICogKDEuMCAtIE1hdGguZXhwKC1pbmxhbmQgLyAxMC42KSk7XG4gICAgY29uc3QganVuZ2xlUmFtcCA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKGlubGFuZCwgMTIsIDQyKTtcbiAgICBjb25zdCBqdW5nbGVMaWZ0ID0gMS44ICoganVuZ2xlUmFtcCAqICgwLjM1ICsgMC42NSAqIE1hdGgubWluKDEuNCwgTWF0aC5tYXgoMCwgKGlubGFuZCAtIDEyKSAvIDI4KSkpO1xuICAgIGggPSBiZWFjaCArIGp1bmdsZUxpZnQ7XG4gIH1cblxuICAvLyBTbW9vdGhseSBibGVuZCBzZWFiZWQgYW5kIGxhbmQgbWljcm8tdW5kdWxhdGlvbiBhY3Jvc3MgdGhlIHNob3JlbGluZVxuICBjb25zdCBzZWFOb2lzZSA9IE1hdGguc2luKHggKiAwLjExICsgeiAqIDAuMDgpICogMC4yNDtcbiAgY29uc3QgbGFuZE5vaXNlID0gTWF0aC5zaW4oeCAqIDAuMDkpICogTWF0aC5jb3MoeiAqIDAuMDkpICogMC40MDtcbiAgY29uc3Qgc2VhQmxlbmQgPSBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcChkaXN0RnJvbVNob3JlLCAtNC41LCA0LjUpO1xuICBoICs9IFRIUkVFLk1hdGhVdGlscy5sZXJwKGxhbmROb2lzZSwgc2VhTm9pc2UsIHNlYUJsZW5kKTtcblxuICAvLyBGbGFua2luZyBjb2FzdGFsIGhlYWRsYW5kcyAmIGJhY2sgY292ZSByaW0gc2hhcGVkIGludG8gbG93LCByb3VuZGVkIGthcnN0IGhpbGxzXG4gIC8vIChzbW9vdGhseSBjcmVzdGluZyBhbmQgcm91bmRpbmcgZG93biB0b3dhcmQgdGhlIG91dGVyIG1lc2ggYm9yZGVyIHNvIGNvcm5lcnMgbmV2ZXIgZm9ybSBzaGFycCBwZWFrcylcbiAgbGV0IHNpZGVOb3JtID0gMDtcbiAgY29uc3Qgc2lkZURpc3QgPSBNYXRoLmFicyh4KSAtIDMyO1xuICBpZiAoc2lkZURpc3QgPiAwKSB7XG4gICAgY29uc3QgekZhZGUgPSAxLjAgLSBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcCh6LCA4LCAzOCk7XG4gICAgY29uc3Qgc3QgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoc2lkZURpc3QgLyAzMiwgMCwgMSk7XG4gICAgY29uc3QgcmlzZSA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKHN0LCAwLjAsIDAuNTUpO1xuICAgIGNvbnN0IGJhY2tTbG9wZSA9IDEuMCAtIDAuNzggKiBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcChzdCwgMC41MCwgMS4wKTtcbiAgICBzaWRlTm9ybSA9IHJpc2UgKiBiYWNrU2xvcGUgKiB6RmFkZTtcbiAgfVxuXG4gIGxldCBiYWNrTm9ybSA9IDA7XG4gIGlmICh6IDwgLTM1KSB7XG4gICAgY29uc3QgYmFja0Rpc3QgPSAtMzUgLSB6O1xuICAgIGNvbnN0IGJ0ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGJhY2tEaXN0IC8gMjksIDAsIDEpO1xuICAgIGNvbnN0IHJpc2UgPSBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcChidCwgMC4wLCAwLjU1KTtcbiAgICBjb25zdCBiYWNrU2xvcGUgPSAxLjAgLSAwLjc4ICogVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAoYnQsIDAuNTAsIDEuMCk7XG4gICAgYmFja05vcm0gPSByaXNlICogYmFja1Nsb3BlO1xuICB9XG5cbiAgaWYgKHNpZGVOb3JtID4gMCB8fCBiYWNrTm9ybSA+IDApIHtcbiAgICAvLyBTY3JlZW4tYmxlbmQgc2lkZSBhbmQgYmFjayBoaWxscyBzbyB0aGUgb3V0ZXIgY29ybmVycyBzdGF5IGxvdyBhbmQgc21vb3RobHkgcm91bmRlZFxuICAgIGNvbnN0IHJpbU5vcm0gPSAxLjAgLSAoMS4wIC0gc2lkZU5vcm0pICogKDEuMCAtIGJhY2tOb3JtKTtcbiAgICBjb25zdCBoaWxsVW5kdWxhdGlvbiA9IDEuMCArIDAuMTIgKiBNYXRoLnNpbih4ICogMC4wODUgKyAwLjYpICogTWF0aC5jb3MoeiAqIDAuMDg1IC0gMC40KTtcbiAgICBoICs9IHJpbU5vcm0gKiA3LjIgKiBoaWxsVW5kdWxhdGlvbjtcbiAgfVxuXG4gIC8vIFN1YnRsZSBvcmdhbmljIGdyb3VuZCBtb3VuZGluZyBhcm91bmQgaW5sYW5kL2NvYXN0YWwga2Fyc3QgYmFzZXMgc28gY2xpZmZzIHNlYXQgY2xlYW5seVxuICBmb3IgKGxldCBpID0gMDsgaSA8IEtBUlNUX0ZPUk1BVElPTlMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBbY3gsIGN6LCByeCwgLCByel0gPSBLQVJTVF9GT1JNQVRJT05TW2ldO1xuICAgIGlmIChjeiA+IDM0KSBjb250aW51ZTsgLy8gS2VlcCBvZmZzaG9yZSBzZWEtc3RhY2sgc2VhYmVkIGZsYXRcbiAgICBjb25zdCBueCA9ICh4IC0gY3gpIC8gcng7XG4gICAgY29uc3QgbnogPSAoeiAtIGN6KSAvIHJ6O1xuICAgIGNvbnN0IHJOb3JtID0gTWF0aC5oeXBvdChueCwgbnopO1xuICAgIGlmIChyTm9ybSA8IDEuNjUpIHtcbiAgICAgIGNvbnN0IHNraXJ0ID0gMS4wIC0gVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAock5vcm0sIDAuODUsIDEuNjUpO1xuICAgICAgaCArPSBza2lydCAqIDEuNDU7XG4gICAgfVxuICB9XG5cbiAgLy8gU21vb3RoIHRlcnJhY2UgZm9yIHRoZSBjbGlmZnNpZGUgbXVzaHJvb20gYmFsbG9vbiBsYXVuY2ggcGFkXG4gIGNvbnN0IGR4ID0geCAtIEJBTExPT05fUEFELng7XG4gIGNvbnN0IGR6ID0geiAtIEJBTExPT05fUEFELno7XG4gIGNvbnN0IHBhZERpc3QgPSBNYXRoLmh5cG90KGR4LCBkeik7XG4gIGlmIChwYWREaXN0IDwgQkFMTE9PTl9QQUQucmFkaXVzICsgNy41KSB7XG4gICAgY29uc3QgYmxlbmQgPSAxLjAgLSBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcChwYWREaXN0LCBCQUxMT09OX1BBRC5yYWRpdXMgKyAwLjEsIEJBTExPT05fUEFELnJhZGl1cyArIDcuNSk7XG4gICAgaCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKGgsIEJBTExPT05fUEFELnksIGJsZW5kKTtcbiAgfVxuXG4gIHJldHVybiBoO1xufVxuXG5mdW5jdGlvbiBsb2FkUmVwZWF0VGV4dHVyZShsb2FkZXI6IFRIUkVFLlRleHR1cmVMb2FkZXIsIHBhdGg6IHN0cmluZywgcmVwZWF0OiBudW1iZXIsIGlzQ29sb3I6IGJvb2xlYW4pOiBUSFJFRS5UZXh0dXJlIHtcbiAgY29uc3QgdGV4ID0gbG9hZGVyLmxvYWQocGF0aCk7XG4gIHRleC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICB0ZXgud3JhcFQgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgdGV4LnJlcGVhdC5zZXQocmVwZWF0LCByZXBlYXQpO1xuICBpZiAoaXNDb2xvcikge1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gIH1cbiAgcmV0dXJuIHRleDtcbn1cblxuZXhwb3J0IGNsYXNzIENvdmVFbnZpcm9ubWVudCB7XG4gIHB1YmxpYyByZWFkb25seSBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgcmVhZG9ubHkgY2xpZmZNZXNoZXM6IFRIUkVFLk1lc2hbXSA9IFtdO1xuICBwdWJsaWMgdGVycmFpbk1lc2ghOiBUSFJFRS5NZXNoO1xuICBwdWJsaWMgd2F0ZXJNZXNoITogVEhSRUUuTWVzaDtcbiAgcHVibGljIHNreVVuaWZvcm1zOiB7XG4gICAgdVJhaW46IHsgdmFsdWU6IG51bWJlciB9O1xuICAgIHVUaW1lOiB7IHZhbHVlOiBudW1iZXIgfTtcbiAgfTtcbiAgcHJpdmF0ZSB3YXRlckdlbyE6IFRIUkVFLlBsYW5lR2VvbWV0cnk7XG4gIHByaXZhdGUgd2F0ZXJCYXNlWSE6IEZsb2F0MzJBcnJheTtcbiAgcHJpdmF0ZSByYWluTGluZXMhOiBUSFJFRS5MaW5lU2VnbWVudHM7XG4gIHByaXZhdGUgcmFpblBvc2l0aW9ucyE6IEZsb2F0MzJBcnJheTtcbiAgcHJpdmF0ZSBiaW9Nb3RlcyE6IFRIUkVFLlBvaW50cztcbiAgcHJpdmF0ZSBiaW9Qb3NpdGlvbnMhOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgYnViYmxlUG9pbnRzITogVEhSRUUuUG9pbnRzO1xuICBwcml2YXRlIGJ1YmJsZVBvc2l0aW9ucyE6IEZsb2F0MzJBcnJheTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogVEhSRUUuU2NlbmUpIHtcbiAgICB0aGlzLnNreVVuaWZvcm1zID0ge1xuICAgICAgdVJhaW46IHsgdmFsdWU6IDAgfSxcbiAgICAgIHVUaW1lOiB7IHZhbHVlOiAwIH0sXG4gICAgfTtcblxuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgdGhpcy5idWlsZFNreURvbWUoKTtcbiAgICB0aGlzLmJ1aWxkVGVycmFpbih0ZXhMb2FkZXIpO1xuICAgIHRoaXMuYnVpbGRLYXJzdENsaWZmcyh0ZXhMb2FkZXIpO1xuICAgIHRoaXMuYnVpbGRXYXRlcih0ZXhMb2FkZXIpO1xuICAgIHRoaXMuYnVpbGRQYXJ0aWNsZXMoKTtcblxuICAgIHNjZW5lLmFkZCh0aGlzLmdyb3VwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTa3lEb21lKCk6IHZvaWQge1xuICAgIGNvbnN0IHNreUdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgyMzAsIDMyLCAyMCk7XG4gICAgY29uc3Qgc2t5TWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHNpZGU6IFRIUkVFLkJhY2tTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICB1bmlmb3JtczogdGhpcy5za3lVbmlmb3JtcyxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkUG9zO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdmVjNCB3cCA9IG1vZGVsTWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgICB2V29ybGRQb3MgPSB3cC54eXo7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogdmlld01hdHJpeCAqIHdwO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1UmFpbjtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZFBvcztcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZlYzMgZGlyID0gbm9ybWFsaXplKHZXb3JsZFBvcyk7XG4gICAgICAgICAgZmxvYXQgaCA9IGNsYW1wKGRpci55LCAwLjAsIDEuMCk7XG4gICAgICAgICAgLy8gTGluZWFyLXNwYWNlIGNvbG9ycyB0dW5lZCBmb3IgQUNFU0ZpbG1pY1RvbmVNYXBwaW5nICsgc1JHQiBvdXRwdXRcbiAgICAgICAgICB2ZWMzIHN1bm55WmVuaXRoID0gdmVjMygwLjAxMiwgMC4xNDUsIDAuNTgpO1xuICAgICAgICAgIHZlYzMgc3VubnlIb3Jpem9uID0gdmVjMygwLjA0MiwgMC4yODUsIDAuNzIpO1xuICAgICAgICAgIHZlYzMgcmFpblplbml0aCA9IHZlYzMoMC4wNiwgMC4xNCwgMC4yNCk7XG4gICAgICAgICAgdmVjMyByYWluSG9yaXpvbiA9IHZlYzMoMC4xOCwgMC4zMCwgMC4zOCk7XG4gICAgICAgICAgdmVjMyB6ZW5pdGggPSBtaXgoc3VubnlaZW5pdGgsIHJhaW5aZW5pdGgsIHVSYWluKTtcbiAgICAgICAgICB2ZWMzIGhvcml6b24gPSBtaXgoc3VubnlIb3Jpem9uLCByYWluSG9yaXpvbiwgdVJhaW4pO1xuICAgICAgICAgIHZlYzMgY29sID0gbWl4KGhvcml6b24sIHplbml0aCwgcG93KGgsIDAuNTUpKTtcblxuICAgICAgICAgIC8vIFN1YnRsZSwgdGlnaHRseSBjb250YWluZWQgc3VuIGRpc2Mgd2l0aCBtaW5pbWFsIGdsYXJlXG4gICAgICAgICAgdmVjMyBzdW5EaXIgPSBub3JtYWxpemUodmVjMygwLjQyLCAwLjU2LCAwLjU1KSk7XG4gICAgICAgICAgZmxvYXQgc3VuRG90ID0gbWF4KGRvdChkaXIsIHN1bkRpciksIDAuMCk7XG4gICAgICAgICAgY29sICs9IHZlYzMoMC44NSwgMC44MiwgMC42OCkgKiBwb3coc3VuRG90LCAyMjAuMCkgKiAwLjEyICogKDEuMCAtIHVSYWluICogMC45KTtcbiAgICAgICAgICBjb2wgKz0gdmVjMygwLjg4LCAwLjg1LCAwLjc0KSAqIHNtb290aHN0ZXAoMC45OTg4LCAwLjk5OTcsIHN1bkRvdCkgKiAwLjMyICogKDEuMCAtIHVSYWluICogMC45Mik7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgY29uc3Qgc2t5ID0gbmV3IFRIUkVFLk1lc2goc2t5R2VvLCBza3lNYXQpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHNreSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVGVycmFpbihsb2FkZXI6IFRIUkVFLlRleHR1cmVMb2FkZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaXplWCA9IDEyODtcbiAgICBjb25zdCBzaXplWiA9IDEyODtcbiAgICBjb25zdCBzZWdzID0gMTYwO1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KHNpemVYLCBzaXplWiwgc2Vncywgc2Vncyk7XG4gICAgZ2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcblxuICAgIGNvbnN0IHBvcyA9IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICBjb25zdCBzcGxhdHMgPSBuZXcgRmxvYXQzMkFycmF5KHBvcy5jb3VudCAqIDQpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb3MuY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeCA9IHBvcy5nZXRYKGkpO1xuICAgICAgY29uc3QgeiA9IHBvcy5nZXRaKGkpO1xuICAgICAgY29uc3QgeSA9IGdldFRlcnJhaW5IZWlnaHQoeCwgeik7XG4gICAgICBwb3Muc2V0WShpLCB5KTtcbiAgICB9XG4gICAgZ2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG5cbiAgICBjb25zdCBub3JtID0gZ2VvLmF0dHJpYnV0ZXMubm9ybWFsIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gcG9zLmdldFgoaSk7XG4gICAgICBjb25zdCB5ID0gcG9zLmdldFkoaSk7XG4gICAgICBjb25zdCB6ID0gcG9zLmdldFooaSk7XG4gICAgICBjb25zdCBueSA9IG5vcm0uZ2V0WShpKTtcblxuICAgICAgY29uc3Qgc2hvcmVaID0gZ2V0U2hvcmVsaW5lWih4KTtcbiAgICAgIGNvbnN0IGRpc3RTZWEgPSB6IC0gc2hvcmVaO1xuXG4gICAgICBsZXQgd1NlYWJlZCA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKGRpc3RTZWEsIC0xLjUsIDQuNSk7XG4gICAgICBsZXQgd0p1bmdsZSA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKC1kaXN0U2VhLCA4LjAsIDE3LjApO1xuICAgICAgbGV0IHdDbGlmZiA9IFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKDAuNzggLSBueSwgMC4wLCAwLjI4KTtcbiAgICAgIGlmICh5ID4gNS41KSB3Q2xpZmYgPSBNYXRoLm1heCh3Q2xpZmYsIFRIUkVFLk1hdGhVdGlscy5zbW9vdGhzdGVwKHksIDUuNSwgOS41KSk7XG5cbiAgICAgIGxldCB3U2FuZCA9IE1hdGgubWF4KDAsIDEuMCAtIE1hdGgubWF4KHdTZWFiZWQsIHdKdW5nbGUpKTtcbiAgICAgIGNvbnN0IGJhc2VTdW0gPSB3U2VhYmVkICsgd1NhbmQgKyB3SnVuZ2xlICsgMWUtNDtcbiAgICAgIHdTZWFiZWQgLz0gYmFzZVN1bTtcbiAgICAgIHdTYW5kIC89IGJhc2VTdW07XG4gICAgICB3SnVuZ2xlIC89IGJhc2VTdW07XG5cbiAgICAgIC8vIEJsZW5kIGNsaWZmIG92ZXIgdG9wXG4gICAgICB3U2VhYmVkICo9IDEgLSB3Q2xpZmY7XG4gICAgICB3U2FuZCAqPSAxIC0gd0NsaWZmO1xuICAgICAgd0p1bmdsZSAqPSAxIC0gd0NsaWZmO1xuXG4gICAgICBzcGxhdHNbaSAqIDQgKyAwXSA9IHdTZWFiZWQ7XG4gICAgICBzcGxhdHNbaSAqIDQgKyAxXSA9IHdTYW5kO1xuICAgICAgc3BsYXRzW2kgKiA0ICsgMl0gPSB3SnVuZ2xlO1xuICAgICAgc3BsYXRzW2kgKiA0ICsgM10gPSB3Q2xpZmY7XG4gICAgfVxuICAgIGdlby5zZXRBdHRyaWJ1dGUoJ2FTcGxhdCcsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUoc3BsYXRzLCA0KSk7XG5cbiAgICBjb25zdCB0ZXhTZWFiZWQgPSBsb2FkUmVwZWF0VGV4dHVyZShsb2FkZXIsICdhc3NldHMvdGV4dHVyZXMvc2VhYmVkLnBuZycsIDE4LCB0cnVlKTtcbiAgICBjb25zdCB0ZXhTYW5kID0gbG9hZFJlcGVhdFRleHR1cmUobG9hZGVyLCAnYXNzZXRzL3RleHR1cmVzL3NhbmQucG5nJywgMTgsIHRydWUpO1xuICAgIGNvbnN0IHRleEp1bmdsZSA9IGxvYWRSZXBlYXRUZXh0dXJlKGxvYWRlciwgJ2Fzc2V0cy90ZXh0dXJlcy9qdW5nbGVfZmxvb3IucG5nJywgMTgsIHRydWUpO1xuICAgIGNvbnN0IHRleExpbWVzdG9uZSA9IGxvYWRSZXBlYXRUZXh0dXJlKGxvYWRlciwgJ2Fzc2V0cy90ZXh0dXJlcy9saW1lc3RvbmUucG5nJywgMTQsIHRydWUpO1xuXG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIHJvdWdobmVzczogMC44OCxcbiAgICAgIG1ldGFsbmVzczogMC4wMixcbiAgICAgIG1hcDogdGV4U2FuZCxcbiAgICB9KTtcblxuICAgIG1hdC5vbkJlZm9yZUNvbXBpbGUgPSAoc2hhZGVyKSA9PiB7XG4gICAgICBzaGFkZXIudW5pZm9ybXMudVRleFNlYWJlZCA9IHsgdmFsdWU6IHRleFNlYWJlZCB9O1xuICAgICAgc2hhZGVyLnVuaWZvcm1zLnVUZXhTYW5kID0geyB2YWx1ZTogdGV4U2FuZCB9O1xuICAgICAgc2hhZGVyLnVuaWZvcm1zLnVUZXhKdW5nbGUgPSB7IHZhbHVlOiB0ZXhKdW5nbGUgfTtcbiAgICAgIHNoYWRlci51bmlmb3Jtcy51VGV4TGltZXN0b25lID0geyB2YWx1ZTogdGV4TGltZXN0b25lIH07XG5cbiAgICAgIHNoYWRlci52ZXJ0ZXhTaGFkZXIgPSBzaGFkZXIudmVydGV4U2hhZGVyXG4gICAgICAgIC5yZXBsYWNlKFxuICAgICAgICAgICcjaW5jbHVkZSA8Y29tbW9uPicsXG4gICAgICAgICAgYCNpbmNsdWRlIDxjb21tb24+XG4gICAgICAgICAgIGF0dHJpYnV0ZSB2ZWM0IGFTcGxhdDtcbiAgICAgICAgICAgdmFyeWluZyB2ZWM0IHZTcGxhdDtcbiAgICAgICAgICAgdmFyeWluZyB2ZWMyIHZUZXJyYWluVXY7YFxuICAgICAgICApXG4gICAgICAgIC5yZXBsYWNlKFxuICAgICAgICAgICcjaW5jbHVkZSA8YmVnaW5fdmVydGV4PicsXG4gICAgICAgICAgYCNpbmNsdWRlIDxiZWdpbl92ZXJ0ZXg+XG4gICAgICAgICAgIHZTcGxhdCA9IGFTcGxhdDtcbiAgICAgICAgICAgdlRlcnJhaW5VdiA9IHV2ICogMTguMDtgXG4gICAgICAgICk7XG5cbiAgICAgIHNoYWRlci5mcmFnbWVudFNoYWRlciA9IHNoYWRlci5mcmFnbWVudFNoYWRlclxuICAgICAgICAucmVwbGFjZShcbiAgICAgICAgICAnI2luY2x1ZGUgPGNvbW1vbj4nLFxuICAgICAgICAgIGAjaW5jbHVkZSA8Y29tbW9uPlxuICAgICAgICAgICB1bmlmb3JtIHNhbXBsZXIyRCB1VGV4U2VhYmVkO1xuICAgICAgICAgICB1bmlmb3JtIHNhbXBsZXIyRCB1VGV4U2FuZDtcbiAgICAgICAgICAgdW5pZm9ybSBzYW1wbGVyMkQgdVRleEp1bmdsZTtcbiAgICAgICAgICAgdW5pZm9ybSBzYW1wbGVyMkQgdVRleExpbWVzdG9uZTtcbiAgICAgICAgICAgdmFyeWluZyB2ZWM0IHZTcGxhdDtcbiAgICAgICAgICAgdmFyeWluZyB2ZWMyIHZUZXJyYWluVXY7YFxuICAgICAgICApXG4gICAgICAgIC5yZXBsYWNlKFxuICAgICAgICAgICcjaW5jbHVkZSA8bWFwX2ZyYWdtZW50PicsXG4gICAgICAgICAgYHZlYzQgY1NlYSA9IHRleHR1cmUyRCh1VGV4U2VhYmVkLCB2VGVycmFpblV2KTtcbiAgICAgICAgICAgdmVjNCBjU2FuZCA9IHRleHR1cmUyRCh1VGV4U2FuZCwgdlRlcnJhaW5Vdik7XG4gICAgICAgICAgIHZlYzQgY0puZyA9IHRleHR1cmUyRCh1VGV4SnVuZ2xlLCB2VGVycmFpblV2KTtcbiAgICAgICAgICAgdmVjNCBjTGltID0gdGV4dHVyZTJEKHVUZXhMaW1lc3RvbmUsIHZUZXJyYWluVXYgKiAwLjgpO1xuICAgICAgICAgICB2ZWM0IGJsZW5kZWQgPSBjU2VhICogdlNwbGF0LnggKyBjU2FuZCAqIHZTcGxhdC55ICsgY0puZyAqIHZTcGxhdC56ICsgY0xpbSAqIHZTcGxhdC53O1xuICAgICAgICAgICBkaWZmdXNlQ29sb3IgKj0gYmxlbmRlZDtgXG4gICAgICAgICk7XG4gICAgfTtcblxuICAgIHRoaXMudGVycmFpbk1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIG1hdCk7XG4gICAgdGhpcy50ZXJyYWluTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmdyb3VwLmFkZCh0aGlzLnRlcnJhaW5NZXNoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRLYXJzdENsaWZmcyhsb2FkZXI6IFRIUkVFLlRleHR1cmVMb2FkZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0ZXhBbGJlZG8gPSBsb2FkUmVwZWF0VGV4dHVyZShsb2FkZXIsICdhc3NldHMvdGV4dHVyZXMvbGltZXN0b25lLnBuZycsIDMsIHRydWUpO1xuICAgIGNvbnN0IHRleE5vcm1hbCA9IGxvYWRSZXBlYXRUZXh0dXJlKGxvYWRlciwgJ2Fzc2V0cy90ZXh0dXJlcy9saW1lc3RvbmVfbm9ybWFsLnBuZycsIDMsIGZhbHNlKTtcbiAgICBjb25zdCB0ZXhSb3VnaCA9IGxvYWRSZXBlYXRUZXh0dXJlKGxvYWRlciwgJ2Fzc2V0cy90ZXh0dXJlcy9saW1lc3RvbmVfcm91Z2huZXNzLnBuZycsIDMsIGZhbHNlKTtcblxuICAgIGNvbnN0IGNsaWZmTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGV4QWxiZWRvLFxuICAgICAgbm9ybWFsTWFwOiB0ZXhOb3JtYWwsXG4gICAgICByb3VnaG5lc3NNYXA6IHRleFJvdWdoLFxuICAgICAgcm91Z2huZXNzOiAwLjkyLFxuICAgIH0pO1xuXG4gICAgY29uc3QgZm9saWFnZUNhcE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjZmZmZmZmJyksXG4gICAgICBlbWlzc2l2ZTogbmV3IFRIUkVFLkNvbG9yKCcjMGM0YTFhJyksXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4xMCxcbiAgICAgIHJvdWdobmVzczogMC41MixcbiAgICAgIG1ldGFsbmVzczogMC4wLFxuICAgICAgdmVydGV4Q29sb3JzOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgY29uc3Qgc2hhZG93TGVhZkNvbCA9IG5ldyBUSFJFRS5Db2xvcignIzA4NDUxZScpO1xuICAgIGNvbnN0IG1pZExlYWZDb2wgPSBuZXcgVEhSRUUuQ29sb3IoJyMxOGE2MzgnKTtcbiAgICBjb25zdCBzdW5MZWFmQ29sID0gbmV3IFRIUkVFLkNvbG9yKCcjYTRmMDIyJyk7XG4gICAgY29uc3QgcGVha0xlYWZDb2wgPSBuZXcgVEhSRUUuQ29sb3IoJyNkMmZmM2QnKTtcbiAgICBjb25zdCB0bXBDb2wgPSBuZXcgVEhSRUUuQ29sb3IoKTtcblxuICAgIGNvbnN0IG1ha2VGb2xpYWdlR2VvID0gKHJhZGl1czogbnVtYmVyLCBzZWVkOiBudW1iZXIpOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSA9PiB7XG4gICAgICBjb25zdCBiYXNlID0gbmV3IFRIUkVFLkljb3NhaGVkcm9uR2VvbWV0cnkocmFkaXVzLCAyKTtcbiAgICAgIGNvbnN0IGZnID0gbWVyZ2VWZXJ0aWNlcyhiYXNlLCAxZS00KTtcbiAgICAgIGJhc2UuZGlzcG9zZSgpO1xuICAgICAgY29uc3QgZnAgPSBmZy5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGNvbnN0IGNvbG9ycyA9IG5ldyBGbG9hdDMyQXJyYXkoZnAuY291bnQgKiAzKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZnAuY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCB2eCA9IGZwLmdldFgoaSk7XG4gICAgICAgIGNvbnN0IHZ5ID0gZnAuZ2V0WShpKTtcbiAgICAgICAgY29uc3QgdnogPSBmcC5nZXRaKGkpO1xuICAgICAgICBjb25zdCBtb3R0bGUgPSBNYXRoLnNpbih2eCAqIDEuNCArIHNlZWQpICogTWF0aC5jb3ModnogKiAxLjMgLSBzZWVkKTtcbiAgICAgICAgY29uc3QgYnVtcCA9IDEuMCArIG1vdHRsZSAqIDAuMTQ7XG4gICAgICAgIGZwLnNldFhZWihpLCB2eCAqIGJ1bXAsIHZ5ICogYnVtcCwgdnogKiBidW1wKTtcbiAgICAgICAgY29uc3QgaFJhdyA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCgodnkgLyBNYXRoLm1heCgwLjAxLCByYWRpdXMpICsgMS4wKSAqIDAuNSwgMCwgMSk7XG4gICAgICAgIGNvbnN0IHQgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoaFJhdyAqIDAuODggKyBtb3R0bGUgKiAwLjEwICsgMC4wNSwgMCwgMSk7XG4gICAgICAgIGlmICh0IDwgMC4zOCkge1xuICAgICAgICAgIHRtcENvbC5jb3B5KHNoYWRvd0xlYWZDb2wpLmxlcnAobWlkTGVhZkNvbCwgdCAvIDAuMzgpO1xuICAgICAgICB9IGVsc2UgaWYgKHQgPCAwLjc0KSB7XG4gICAgICAgICAgdG1wQ29sLmNvcHkobWlkTGVhZkNvbCkubGVycChzdW5MZWFmQ29sLCAodCAtIDAuMzgpIC8gMC4zNik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdG1wQ29sLmNvcHkoc3VuTGVhZkNvbCkubGVycChwZWFrTGVhZkNvbCwgKHQgLSAwLjc0KSAvIDAuMjYpO1xuICAgICAgICB9XG4gICAgICAgIGNvbG9yc1tpICogMyArIDBdID0gdG1wQ29sLnI7XG4gICAgICAgIGNvbG9yc1tpICogMyArIDFdID0gdG1wQ29sLmc7XG4gICAgICAgIGNvbG9yc1tpICogMyArIDJdID0gdG1wQ29sLmI7XG4gICAgICB9XG4gICAgICBmZy5zZXRBdHRyaWJ1dGUoJ2NvbG9yJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZShjb2xvcnMsIDMpKTtcbiAgICAgIGZnLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gICAgICByZXR1cm4gZmc7XG4gICAgfTtcblxuICAgIEtBUlNUX0ZPUk1BVElPTlMuZm9yRWFjaCgoW2N4LCBjeiwgcngsIHJ5LCByel0sIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgxLCAzNiwgMjQpO1xuICAgICAgY29uc3QgcCA9IGcuYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHAuY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCB1eCA9IHAuZ2V0WChpKTtcbiAgICAgICAgY29uc3QgdXkgPSBwLmdldFkoaSk7XG4gICAgICAgIGNvbnN0IHV6ID0gcC5nZXRaKGkpO1xuICAgICAgICBjb25zdCBob3JpekxlbiA9IE1hdGguaHlwb3QodXgsIHV6KTtcbiAgICAgICAgY29uc3QgZGlyWCA9IGhvcml6TGVuID4gMWUtNSA/IHV4IC8gaG9yaXpMZW4gOiAwO1xuICAgICAgICBjb25zdCBkaXJaID0gaG9yaXpMZW4gPiAxZS01ID8gdXogLyBob3JpekxlbiA6IDA7XG5cbiAgICAgICAgLy8gQzEtY29udGludW91cyB2ZXJ0aWNhbCBwcm9maWxlOiByb3VuZGVkIGthcnN0IGNyb3duIGFib3ZlLCBicm9hZCBmbGFyZWQgYmFzZSBiZWxvd1xuICAgICAgICBsZXQgYmFzZVI6IG51bWJlcjtcbiAgICAgICAgaWYgKHV5ID49IDApIHtcbiAgICAgICAgICBiYXNlUiA9IE1hdGguc3FydChNYXRoLm1heCgwLCAxIC0gdXkgKiB1eSkpICogKDEuMCAtIDAuMTYgKiBUSFJFRS5NYXRoVXRpbHMuc21vb3Roc3RlcCh1eSwgMC4wLCAwLjg1KSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgZmxhcmUgPSAxLjAgKyAwLjMwICogVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAoLXV5LCAwLjAsIDAuODUpO1xuICAgICAgICAgIGNvbnN0IGNhcENsb3NlID0gMS4wIC0gVEhSRUUuTWF0aFV0aWxzLnNtb290aHN0ZXAoLXV5LCAwLjkyLCAxLjApO1xuICAgICAgICAgIGJhc2VSID0gZmxhcmUgKiBjYXBDbG9zZTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIE9yZ2FuaWMgbGltZXN0b25lIHN0cmF0YSAmIGthcnN0IHN1cmZhY2UgdW5kdWxhdGlvbnMgKHNtb290aCBuZWFyIHBvbGVzKVxuICAgICAgICBjb25zdCBwb2xlRmFkZSA9IE1hdGgubWluKDEsIGhvcml6TGVuICogMy4wKTtcbiAgICAgICAgY29uc3Qgc3RyYXRhID1cbiAgICAgICAgICAoTWF0aC5zaW4odXkgKiA4LjUgKyBpZHggKiAxLjMpICogMC4wNCArXG4gICAgICAgICAgICBNYXRoLnNpbihkaXJYICogMy44ICsgaWR4KSAqIE1hdGguY29zKGRpclogKiAzLjUgLSBpZHgpICogMC4xMSArXG4gICAgICAgICAgICBNYXRoLnNpbihkaXJYICogNi44IC0gZGlyWiAqIDYuMiArIHV5ICogMy42KSAqIDAuMDM1KSAqXG4gICAgICAgICAgcG9sZUZhZGU7XG4gICAgICAgIGNvbnN0IHIgPSBNYXRoLm1heCgwLCBiYXNlUiAqICgxLjAgKyBzdHJhdGEpKTtcblxuICAgICAgICBjb25zdCB2eCA9IGRpclggKiByICogcng7XG4gICAgICAgIGNvbnN0IHZ6ID0gZGlyWiAqIHIgKiByejtcbiAgICAgICAgY29uc3QgdnkgPSAoMC40NiArIHV5ICogMC41NCAtIE1hdGgucG93KE1hdGgubWF4KDAsIC11eSksIDIpICogMC4yNCkgKiByeTtcbiAgICAgICAgcC5zZXRYWVooaSwgdngsIHZ5LCB2eik7XG4gICAgICB9XG4gICAgICBnLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZywgY2xpZmZNYXQpO1xuICAgICAgY29uc3QgYmFzZVkgPSBnZXRUZXJyYWluSGVpZ2h0KGN4LCBjeikgLSAyLjA7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChjeCwgYmFzZVksIGN6KTtcbiAgICAgIG1lc2guY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgdGhpcy5ncm91cC5hZGQobWVzaCk7XG4gICAgICB0aGlzLmNsaWZmTWVzaGVzLnB1c2gobWVzaCk7XG5cbiAgICAgIC8vIE11bHRpLWxheWVyZWQgYnVzaHkgdHJvcGljYWwgZ3JlZW5lcnkgY2x1c3RlcnMgYWNyb3NzIHRoZSBjbGlmZiBjcm93blxuICAgICAgY29uc3QgY2VudGVyQ2FwID0gbmV3IFRIUkVFLk1lc2gobWFrZUZvbGlhZ2VHZW8ocnggKiAwLjU0LCBpZHggKiAxLjcpLCBmb2xpYWdlQ2FwTWF0KTtcbiAgICAgIGNlbnRlckNhcC5zY2FsZS5zZXQoMS4wLCAwLjU1LCByeiAvIHJ4KTtcbiAgICAgIGNlbnRlckNhcC5wb3NpdGlvbi5zZXQoY3gsIGJhc2VZICsgcnkgKiAwLjkzLCBjeik7XG4gICAgICBjZW50ZXJDYXAuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLmdyb3VwLmFkZChjZW50ZXJDYXApO1xuXG4gICAgICBmb3IgKGxldCB0ID0gMDsgdCA8IDU7IHQrKykge1xuICAgICAgICBjb25zdCBhbmcgPSBpZHggKiAxLjQgKyAodCAvIDUpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IHJhZEZyYWMgPSAwLjM2ICsgKHQgJSAyKSAqIDAuMTQ7XG4gICAgICAgIGNvbnN0IGxvYmUgPSBuZXcgVEhSRUUuTWVzaChtYWtlRm9saWFnZUdlbyhyeCAqICgwLjM0IC0gKHQgJSAzKSAqIDAuMDQpLCBpZHggKiAzLjEgKyB0ICogMS43KSwgZm9saWFnZUNhcE1hdCk7XG4gICAgICAgIGxvYmUuc2NhbGUuc2V0KDEuMCwgMC42MiwgMC45NCk7XG4gICAgICAgIGxvYmUucG9zaXRpb24uc2V0KFxuICAgICAgICAgIGN4ICsgTWF0aC5jb3MoYW5nKSAqIHJ4ICogcmFkRnJhYyxcbiAgICAgICAgICBiYXNlWSArIHJ5ICogKDAuODcgKyAodCAlIDIpICogMC4wNiksXG4gICAgICAgICAgY3ogKyBNYXRoLnNpbihhbmcpICogcnogKiByYWRGcmFjXG4gICAgICAgICk7XG4gICAgICAgIGxvYmUuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgIHRoaXMuZ3JvdXAuYWRkKGxvYmUpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFdhdGVyKGxvYWRlcjogVEhSRUUuVGV4dHVyZUxvYWRlcik6IHZvaWQge1xuICAgIHRoaXMud2F0ZXJHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxODAsIDEyOCwgNjQsIDQ4KTtcbiAgICB0aGlzLndhdGVyR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBwb3MgPSB0aGlzLndhdGVyR2VvLmF0dHJpYnV0ZXMucG9zaXRpb24gYXMgVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuICAgIHRoaXMud2F0ZXJCYXNlWSA9IG5ldyBGbG9hdDMyQXJyYXkocG9zLmNvdW50KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgICB0aGlzLndhdGVyQmFzZVlbaV0gPSBwb3MuZ2V0WShpKTtcbiAgICB9XG5cbiAgICBjb25zdCBub3JtYWxUZXggPSBsb2FkUmVwZWF0VGV4dHVyZShsb2FkZXIsICdhc3NldHMvdGV4dHVyZXMvc2VhYmVkX25vcm1hbC5wbmcnLCAxNiwgZmFsc2UpO1xuICAgIGNvbnN0IHdhdGVyTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyMyMmUzZDgnKSxcbiAgICAgIGVtaXNzaXZlOiBuZXcgVEhSRUUuQ29sb3IoJyMwOTRkNWMnKSxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjI4LFxuICAgICAgcm91Z2huZXNzOiAwLjE0LFxuICAgICAgbWV0YWxuZXNzOiAwLjEyLFxuICAgICAgbm9ybWFsTWFwOiBub3JtYWxUZXgsXG4gICAgICBub3JtYWxTY2FsZTogbmV3IFRIUkVFLlZlY3RvcjIoMC4zNSwgMC4zNSksXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNzIsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuXG4gICAgdGhpcy53YXRlck1lc2ggPSBuZXcgVEhSRUUuTWVzaCh0aGlzLndhdGVyR2VvLCB3YXRlck1hdCk7XG4gICAgdGhpcy53YXRlck1lc2gucG9zaXRpb24uc2V0KDAsIFdBVEVSX0xFVkVMLCA0Mik7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy53YXRlck1lc2gpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICAvLyAxLiBSYWluIHN0cmVha3NcbiAgICBjb25zdCByYWluQ291bnQgPSA4NTA7XG4gICAgdGhpcy5yYWluUG9zaXRpb25zID0gbmV3IEZsb2F0MzJBcnJheShyYWluQ291bnQgKiA2KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHJhaW5Db3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNDQ7XG4gICAgICBjb25zdCB5ID0gTWF0aC5yYW5kb20oKSAqIDIyO1xuICAgICAgY29uc3QgeiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ0O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgMF0gPSB4O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgMV0gPSB5O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgMl0gPSB6O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKiA2ICsgM10gPSB4IC0gMC4xNTtcbiAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICogNiArIDRdID0geSAtIDAuODU7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSAqIDYgKyA1XSA9IHo7XG4gICAgfVxuICAgIGNvbnN0IHJhaW5HZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICByYWluR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuQnVmZmVyQXR0cmlidXRlKHRoaXMucmFpblBvc2l0aW9ucywgMykpO1xuICAgIGNvbnN0IHJhaW5NYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4YmVmMmZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLFxuICAgIH0pO1xuICAgIHRoaXMucmFpbkxpbmVzID0gbmV3IFRIUkVFLkxpbmVTZWdtZW50cyhyYWluR2VvLCByYWluTWF0KTtcbiAgICB0aGlzLnJhaW5MaW5lcy5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5yYWluTGluZXMpO1xuXG4gICAgLy8gMi4gQmlvbHVtaW5lc2NlbnQgcmVlZiBtb3Rlc1xuICAgIGNvbnN0IGJpb0NvdW50ID0gMTgwO1xuICAgIHRoaXMuYmlvUG9zaXRpb25zID0gbmV3IEZsb2F0MzJBcnJheShiaW9Db3VudCAqIDMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmlvQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ2O1xuICAgICAgY29uc3QgeiA9IDEwICsgTWF0aC5yYW5kb20oKSAqIDI2O1xuICAgICAgY29uc3QgeSA9IGdldFRlcnJhaW5IZWlnaHQoeCwgeikgKyAwLjQgKyBNYXRoLnJhbmRvbSgpICogMi4yO1xuICAgICAgdGhpcy5iaW9Qb3NpdGlvbnNbaSAqIDMgKyAwXSA9IHg7XG4gICAgICB0aGlzLmJpb1Bvc2l0aW9uc1tpICogMyArIDFdID0gTWF0aC5taW4oLTAuMjUsIHkpO1xuICAgICAgdGhpcy5iaW9Qb3NpdGlvbnNbaSAqIDMgKyAyXSA9IHo7XG4gICAgfVxuICAgIGNvbnN0IGJpb0dlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGJpb0dlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZSh0aGlzLmJpb1Bvc2l0aW9ucywgMykpO1xuICAgIGNvbnN0IGJpb01hdCA9IG5ldyBUSFJFRS5Qb2ludHNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg1OGZmZDksXG4gICAgICBzaXplOiAwLjE4LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjg1LFxuICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLmJpb01vdGVzID0gbmV3IFRIUkVFLlBvaW50cyhiaW9HZW8sIGJpb01hdCk7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5iaW9Nb3Rlcyk7XG5cbiAgICAvLyAzLiBVbmRlcndhdGVyIGJ1YmJsZXNcbiAgICBjb25zdCBiQ291bnQgPSAxMTA7XG4gICAgdGhpcy5idWJibGVQb3NpdGlvbnMgPSBuZXcgRmxvYXQzMkFycmF5KGJDb3VudCAqIDMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYkNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0MDtcbiAgICAgIGNvbnN0IHogPSAxMSArIE1hdGgucmFuZG9tKCkgKiAyMjtcbiAgICAgIGNvbnN0IGZsb29yID0gZ2V0VGVycmFpbkhlaWdodCh4LCB6KTtcbiAgICAgIHRoaXMuYnViYmxlUG9zaXRpb25zW2kgKiAzICsgMF0gPSB4O1xuICAgICAgdGhpcy5idWJibGVQb3NpdGlvbnNbaSAqIDMgKyAxXSA9IGZsb29yICsgTWF0aC5yYW5kb20oKSAqIE1hdGgubWF4KDAuNSwgLWZsb29yKTtcbiAgICAgIHRoaXMuYnViYmxlUG9zaXRpb25zW2kgKiAzICsgMl0gPSB6O1xuICAgIH1cbiAgICBjb25zdCBiR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gICAgYkdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZSh0aGlzLmJ1YmJsZVBvc2l0aW9ucywgMykpO1xuICAgIGNvbnN0IGJNYXQgPSBuZXcgVEhSRUUuUG9pbnRzTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZTZmZmZmLFxuICAgICAgc2l6ZTogMC4xMixcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC43LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5idWJibGVQb2ludHMgPSBuZXcgVEhSRUUuUG9pbnRzKGJHZW8sIGJNYXQpO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuYnViYmxlUG9pbnRzKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUodGltZTogbnVtYmVyLCBkdDogbnVtYmVyLCBwbGF5ZXJYOiBudW1iZXIsIHBsYXllclo6IG51bWJlciwgcmFpbkZhY3RvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5za3lVbmlmb3Jtcy51VGltZS52YWx1ZSA9IHRpbWU7XG4gICAgdGhpcy5za3lVbmlmb3Jtcy51UmFpbi52YWx1ZSA9IHJhaW5GYWN0b3I7XG5cbiAgICAvLyBHZW50bGUgd2F2ZSBtb3Rpb24gb24gd2F0ZXIgc3VyZmFjZVxuICAgIGNvbnN0IHdQb3MgPSB0aGlzLndhdGVyR2VvLmF0dHJpYnV0ZXMucG9zaXRpb24gYXMgVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuICAgIGNvbnN0IGFtcCA9IDAuMDggKyByYWluRmFjdG9yICogMC4wNztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHdQb3MuY291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgd3ggPSB3UG9zLmdldFgoaSk7XG4gICAgICBjb25zdCB3eiA9IHdQb3MuZ2V0WihpKTtcbiAgICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih3eCAqIDAuMjUgKyB0aW1lICogMS45KSAqIE1hdGguY29zKHd6ICogMC4yMiArIHRpbWUgKiAxLjUpICogYW1wO1xuICAgICAgd1Bvcy5zZXRZKGksIHRoaXMud2F0ZXJCYXNlWVtpXSArIHdhdmUpO1xuICAgIH1cbiAgICB3UG9zLm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuICAgIC8vIFJhaW4gc3RyZWFrIGFuaW1hdGlvbiBjZW50ZXJlZCBhcm91bmQgcGxheWVyXG4gICAgY29uc3Qgck1hdCA9IHRoaXMucmFpbkxpbmVzLm1hdGVyaWFsIGFzIFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsO1xuICAgIHJNYXQub3BhY2l0eSA9IHJhaW5GYWN0b3IgKiAwLjU4O1xuICAgIHRoaXMucmFpbkxpbmVzLnZpc2libGUgPSByYWluRmFjdG9yID4gMC4wMjtcbiAgICBpZiAodGhpcy5yYWluTGluZXMudmlzaWJsZSkge1xuICAgICAgdGhpcy5yYWluTGluZXMucG9zaXRpb24uc2V0KHBsYXllclgsIDAsIHBsYXllclopO1xuICAgICAgY29uc3QgclBvcyA9IHRoaXMucmFpbkxpbmVzLmdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb24gYXMgVEhSRUUuQnVmZmVyQXR0cmlidXRlO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnJhaW5Qb3NpdGlvbnMubGVuZ3RoOyBpICs9IDYpIHtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKyAxXSAtPSBkdCAqIDI0O1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaSArIDRdIC09IGR0ICogMjQ7XG4gICAgICAgIGlmICh0aGlzLnJhaW5Qb3NpdGlvbnNbaSArIDFdIDwgLTEpIHtcbiAgICAgICAgICBjb25zdCBueSA9IDIwICsgTWF0aC5yYW5kb20oKSAqIDQ7XG4gICAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2kgKyAxXSA9IG55O1xuICAgICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpICsgNF0gPSBueSAtIDAuODU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJQb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cblxuICAgIC8vIEJpb2x1bWluZXNjZW50IG1vdGVzIGRyaWZ0XG4gICAgY29uc3QgbVBvcyA9IHRoaXMuYmlvTW90ZXMuZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmJpb1Bvc2l0aW9ucy5sZW5ndGg7IGkgKz0gMykge1xuICAgICAgdGhpcy5iaW9Qb3NpdGlvbnNbaSArIDFdICs9IE1hdGguc2luKHRpbWUgKiAxLjYgKyBpKSAqIGR0ICogMC4xNDtcbiAgICB9XG4gICAgbVBvcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICAvLyBSaXNpbmcgYnViYmxlc1xuICAgIGNvbnN0IGJQb3MgPSB0aGlzLmJ1YmJsZVBvaW50cy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYnViYmxlUG9zaXRpb25zLmxlbmd0aDsgaSArPSAzKSB7XG4gICAgICB0aGlzLmJ1YmJsZVBvc2l0aW9uc1tpICsgMV0gKz0gZHQgKiAxLjI1O1xuICAgICAgaWYgKHRoaXMuYnViYmxlUG9zaXRpb25zW2kgKyAxXSA+IC0wLjEpIHtcbiAgICAgICAgY29uc3QgZmxvb3IgPSBnZXRUZXJyYWluSGVpZ2h0KHRoaXMuYnViYmxlUG9zaXRpb25zW2ldLCB0aGlzLmJ1YmJsZVBvc2l0aW9uc1tpICsgMl0pO1xuICAgICAgICB0aGlzLmJ1YmJsZVBvc2l0aW9uc1tpICsgMV0gPSBNYXRoLm1pbigtMC40LCBmbG9vciArIDAuMSk7XG4gICAgICB9XG4gICAgfVxuICAgIGJQb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgU1BFQ0lNRU5fREVGUyB9IGZyb20gJy4uL2RhdGEvbXljb2xvZ3knO1xuaW1wb3J0IHsgTW9ycGhvbG9neUlkLCBXb3JsZFNwZWNpbWVuU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBCQUxMT09OX1BBRCwgZ2V0VGVycmFpbkhlaWdodCwgS0FSU1RfRk9STUFUSU9OUywgUkFJTl9EUlVNX1BPUyB9IGZyb20gJy4vVGVycmFpbic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3BlY2ltZW5WaXN1YWwgZXh0ZW5kcyBXb3JsZFNwZWNpbWVuU3RhdGUge1xuICBncm91cDogVEhSRUUuR3JvdXA7XG4gIGJlYWNvblJpbmc6IFRIUkVFLk1lc2g7XG4gIGJlYWNvbkxpZ2h0OiBUSFJFRS5Qb2ludExpZ2h0O1xuICBkaXNndWlzZUdyb3VwOiBUSFJFRS5Hcm91cDtcbiAgc3BlY2ltZW5NZXNoOiBUSFJFRS5Hcm91cDtcbn1cblxuY29uc3QgU1BFQ0lNRU5fUExBQ0VNRU5UUzogUmVjb3JkPE1vcnBob2xvZ3lJZCwgW251bWJlciwgbnVtYmVyXT4gPSB7XG4gIC8vIDQgVW5kZXJ3YXRlciBNeWNvcmFsIHNwZWNpbWVucyBkaXNndWlzZWQgYW1vbmcgc2VhIGZhbnNcbiAgdHJ1ZV9oeXBoYWU6IFstMTEuNSwgMTUuNV0sXG4gIHBzZXVkb2h5cGhhZTogWy0zLjUsIDIyLjVdLFxuICBzZXB0YXRlZF9oeXBoYWU6IFs2LjUsIDE3LjVdLFxuICBhc2VwdGF0ZV9oeXBoYWU6IFsxMy41LCAyNC41XSxcblxuICAvLyAxMCBMYW5kIC8gSnVuZ2xlIC8gQmx1ZmYgU3BvcmUgc3BlY2ltZW5zXG4gIGFydGhyb2NvbmlkaWE6IFstMTYuMCwgLTE0LjVdLFxuICBwaGlhbG9jb25pZGlhOiBbLTcuMCwgLTE2LjVdLFxuICBhc2Nvc3BvcmVzOiBbMi41LCAtMjIuNV0sIC8vIFJhaW4tc3Byb3V0aW5nXG4gIGJhc2lkaW9zcG9yZXM6IFstMTQuMCwgLTI1LjVdLCAvLyBSYWluLXNwcm91dGluZyAobXVzaHJvb20gZ2lsbHMhKVxuICBzcG9yYW5naW9zcG9yZXM6IFstMjUuMCwgLTE4LjVdLFxuICBibGFzdG9jb25pZGlhOiBbOS4wLCAtMjEuMF0sXG4gIGNobGFteWRvY29uaWRpYTogWy0xLjUsIC0yOS4wXSxcbiAgenlnb3Nwb3JlOiBbMTMuNSwgLTI5LjVdLCAvLyBSYWluLXNwcm91dGluZ1xuICB0dWJlcmN1bGF0ZV9tYWNyb2NvbmlkaWE6IFstMjEuNSwgLTMxLjBdLFxuICBzcGhlcnVsZTogWzI0LjAsIC0yMi41XSxcbn07XG5cbmV4cG9ydCBjbGFzcyBXb3JsZEVudGl0aWVzIHtcbiAgcHVibGljIHJlYWRvbmx5IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyByZWFkb25seSBzcGVjaW1lbnM6IFNwZWNpbWVuVmlzdWFsW10gPSBbXTtcbiAgcHVibGljIGJhbGxvb25Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgbGVuc1ZpZXdNb2RlbCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwdWJsaWMgY3JhYkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHB1YmxpYyByYWluRHJ1bUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgcHJpdmF0ZSBhbWJpZW50Q3JhYnM6IEFycmF5PHsgbWVzaDogVEhSRUUuR3JvdXA7IGN4OiBudW1iZXI7IGN6OiBudW1iZXI7IHBoYXNlOiBudW1iZXIgfT4gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVTdGVhbENyYWI6IHtcbiAgICBhY3RpdmU6IGJvb2xlYW47XG4gICAgdGltZXI6IG51bWJlcjtcbiAgICBkdXJhdGlvbjogbnVtYmVyO1xuICAgIHN0YXJ0UG9zOiBUSFJFRS5WZWN0b3IzO1xuICAgIHRhcmdldFBvczogVEhSRUUuVmVjdG9yMztcbiAgfSA9IHtcbiAgICBhY3RpdmU6IGZhbHNlLFxuICAgIHRpbWVyOiAwLFxuICAgIGR1cmF0aW9uOiAxLjYsXG4gICAgc3RhcnRQb3M6IG5ldyBUSFJFRS5WZWN0b3IzKCksXG4gICAgdGFyZ2V0UG9zOiBuZXcgVEhSRUUuVmVjdG9yMygpLFxuICB9O1xuXG4gIHByaXZhdGUgbG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgcHJpdmF0ZSB0ZW1wbGF0ZXMgPSBuZXcgTWFwPHN0cmluZywgVEhSRUUuR3JvdXA+KCk7XG5cbiAgcHVibGljIGFzeW5jIGxvYWRBbGwoY2FtZXJhOiBUSFJFRS5DYW1lcmEsIGNsaWZmTWVzaGVzOiBUSFJFRS5NZXNoW10gPSBbXSk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHBhdGhzID0gW1xuICAgICAgJ2Fzc2V0cy9tb2RlbHMvbXVzaHJvb21fYmFsbG9vbi5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvY3JhYi5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvc2VhX2Zhbi5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvcGFsbV90cmVlLmdsYicsXG4gICAgICAnYXNzZXRzL21vZGVscy9wYWxtX3RyZWVfbGVhbi5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvcmFpbmZvcmVzdF90cmVlX2EuZ2xiJyxcbiAgICAgICdhc3NldHMvbW9kZWxzL3JhaW5mb3Jlc3RfdHJlZV9iLmdsYicsXG4gICAgICAnYXNzZXRzL21vZGVscy9jbGlmZl9zaHJ1Yi5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvbWFnaWNfbXVzaHJvb20uZ2xiJyxcbiAgICAgICdhc3NldHMvbW9kZWxzL3Ryb3BpY2FsX2Zlcm4uZ2xiJyxcbiAgICAgICdhc3NldHMvbW9kZWxzL21hZ25pZnlpbmdfbGVucy5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvbXljb3JhbF90cnVlLmdsYicsXG4gICAgICAnYXNzZXRzL21vZGVscy9teWNvcmFsX3BzZXVkby5nbGInLFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvbXljb3JhbF9zZXB0YXRlLmdsYicsXG4gICAgICAnYXNzZXRzL21vZGVscy9teWNvcmFsX2FzZXB0YXRlLmdsYicsXG4gICAgXTtcblxuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgcGF0aHMubWFwKGFzeW5jIChwKSA9PiB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgY29uc3QgZ2x0ZiA9IGF3YWl0IHRoaXMubG9hZGVyLmxvYWRBc3luYyhwKTtcbiAgICAgICAgICBnbHRmLnNjZW5lLnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgICAgICAgaWYgKChjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICAgICAgY2hpbGQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgICAgIGNoaWxkLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMudGVtcGxhdGVzLnNldChwLCBnbHRmLnNjZW5lKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdGYWlsZWQgdG8gbG9hZCBHTEI6JywgcCwgZXJyKTtcbiAgICAgICAgfVxuICAgICAgfSlcbiAgICApO1xuXG4gICAgdGhpcy5wbGFjZUJhbGxvb24oKTtcbiAgICB0aGlzLnBsYWNlTGVuc1ZpZXdNb2RlbChjYW1lcmEpO1xuICAgIHRoaXMucGxhY2VDcmFiKCk7XG4gICAgdGhpcy5wbGFjZVJhaW5EcnVtKCk7XG4gICAgdGhpcy5wb3B1bGF0ZUNvdmVGbG9yYUFuZENvcmFscyhjbGlmZk1lc2hlcyk7XG4gICAgdGhpcy5wb3B1bGF0ZVNwZWNpbWVucygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9uZVRlbXBsYXRlKHBhdGg6IHN0cmluZyk6IFRIUkVFLkdyb3VwIHtcbiAgICBjb25zdCB0cGwgPSB0aGlzLnRlbXBsYXRlcy5nZXQocGF0aCk7XG4gICAgcmV0dXJuIHRwbCA/IHRwbC5jbG9uZSh0cnVlKSA6IG5ldyBUSFJFRS5Hcm91cCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZUJhbGxvb24oKTogdm9pZCB7XG4gICAgY29uc3QgbW9kZWwgPSB0aGlzLmNsb25lVGVtcGxhdGUoJ2Fzc2V0cy9tb2RlbHMvbXVzaHJvb21fYmFsbG9vbi5nbGInKTtcbiAgICAvLyBHcm91bmRlZCBjbGVhbmx5IG9uIGNsaWZmc2lkZSBsYXVuY2ggcGFkXG4gICAgY29uc3QgYm94ID0gbmV3IFRIUkVFLkJveDMoKS5zZXRGcm9tT2JqZWN0KG1vZGVsKTtcbiAgICBpZiAoIWJveC5pc0VtcHR5KCkpIHtcbiAgICAgIG1vZGVsLnBvc2l0aW9uLnkgLT0gYm94Lm1pbi55O1xuICAgIH1cbiAgICB0aGlzLmJhbGxvb25Hcm91cC5hZGQobW9kZWwpO1xuXG4gICAgLy8gU3VidGxlIHN0b25lIHBsYXRmb3JtIHJpbmcgYmVuZWF0aCBiYWxsb29uXG4gICAgY29uc3QgcGFkTWVzaCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoQkFMTE9PTl9QQUQucmFkaXVzLCBCQUxMT09OX1BBRC5yYWRpdXMgKyAwLjgsIDAuNDUsIDI0KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAnI2U2ZDZiOCcsIHJvdWdobmVzczogMC44NSB9KVxuICAgICk7XG4gICAgcGFkTWVzaC5wb3NpdGlvbi5zZXQoQkFMTE9PTl9QQUQueCwgQkFMTE9PTl9QQUQueSAtIDAuMTUsIEJBTExPT05fUEFELnopO1xuICAgIHBhZE1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ncm91cC5hZGQocGFkTWVzaCk7XG5cbiAgICAvLyBCaW9sdW1pbmVzY2VudCBiZWFjb24gYXJvdW5kIHBhZFxuICAgIGNvbnN0IGxpZ2h0ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoMHg4Y2ZmMmUsIDIuNSwgMjIsIDEuNSk7XG4gICAgbGlnaHQucG9zaXRpb24uc2V0KDAsIDQuNSwgMCk7XG4gICAgdGhpcy5iYWxsb29uR3JvdXAuYWRkKGxpZ2h0KTtcblxuICAgIHRoaXMuYmFsbG9vbkdyb3VwLnBvc2l0aW9uLnNldChCQUxMT09OX1BBRC54LCBCQUxMT09OX1BBRC55ICsgMC4wNSwgQkFMTE9PTl9QQUQueik7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5iYWxsb29uR3JvdXApO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZUxlbnNWaWV3TW9kZWwoY2FtZXJhOiBUSFJFRS5DYW1lcmEpOiB2b2lkIHtcbiAgICBjb25zdCBtb2RlbCA9IHRoaXMuY2xvbmVUZW1wbGF0ZSgnYXNzZXRzL21vZGVscy9tYWduaWZ5aW5nX2xlbnMuZ2xiJyk7XG4gICAgbW9kZWwuc2NhbGUuc2V0U2NhbGFyKDAuNzYpO1xuICAgIHRoaXMubGVuc1ZpZXdNb2RlbC5hZGQobW9kZWwpO1xuICAgIHRoaXMubGVuc1ZpZXdNb2RlbC5wb3NpdGlvbi5zZXQoMC4zNiwgLTAuMzIsIC0wLjUyKTtcbiAgICB0aGlzLmxlbnNWaWV3TW9kZWwucm90YXRpb24uc2V0KDAuMTgsIC0wLjI4LCAwLjEpO1xuICAgIGNhbWVyYS5hZGQodGhpcy5sZW5zVmlld01vZGVsKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxhY2VDcmFiKCk6IHZvaWQge1xuICAgIGNvbnN0IG1vZGVsID0gdGhpcy5jbG9uZVRlbXBsYXRlKCdhc3NldHMvbW9kZWxzL2NyYWIuZ2xiJyk7XG4gICAgbW9kZWwuc2NhbGUuc2V0U2NhbGFyKDEuMzUpO1xuICAgIHRoaXMuY3JhYkdyb3VwLmFkZChtb2RlbCk7XG4gICAgdGhpcy5jcmFiR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZ3JvdXAuYWRkKHRoaXMuY3JhYkdyb3VwKTtcblxuICAgIC8vIDMgYW1iaWVudCBzaG9yZWxpbmUgY3JhYnNcbiAgICBjb25zdCBzcG90czogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgIFstMTIsIDUuMiwgMC4yXSxcbiAgICAgIFs2LCA1LjYsIDIuMV0sXG4gICAgICBbMTQsIDQuOCwgNC4wXSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgW2N4LCBjeiwgcGhhc2VdIG9mIHNwb3RzKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5jbG9uZVRlbXBsYXRlKCdhc3NldHMvbW9kZWxzL2NyYWIuZ2xiJyk7XG4gICAgICBtLnNjYWxlLnNldFNjYWxhcigwLjg1KTtcbiAgICAgIG0ucG9zaXRpb24uc2V0KGN4LCBnZXRUZXJyYWluSGVpZ2h0KGN4LCBjeiksIGN6KTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKG0pO1xuICAgICAgdGhpcy5hbWJpZW50Q3JhYnMucHVzaCh7IG1lc2g6IG0sIGN4LCBjeiwgcGhhc2UgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVJhaW5EcnVtKCk6IHZvaWQge1xuICAgIGNvbnN0IHkgPSBnZXRUZXJyYWluSGVpZ2h0KFJBSU5fRFJVTV9QT1MueCwgUkFJTl9EUlVNX1BPUy56KTtcbiAgICBjb25zdCBwZWRlc3RhbCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC42MiwgMC43OCwgMC44NSwgMTYpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6ICcjOGE1YTM2Jywgcm91Z2huZXNzOiAwLjc1IH0pXG4gICAgKTtcbiAgICBwZWRlc3RhbC5wb3NpdGlvbi55ID0gMC40MjtcbiAgICBwZWRlc3RhbC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBwZWRlc3RhbC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcblxuICAgIGNvbnN0IGRydW1IZWFkID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjU2LCAwLjU2LCAwLjE0LCAxNiksXG4gICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyMzYWQ2ZmYnLFxuICAgICAgICBlbWlzc2l2ZTogJyMxNDg4Y2MnLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC42NSxcbiAgICAgICAgcm91Z2huZXNzOiAwLjI1LFxuICAgICAgfSlcbiAgICApO1xuICAgIGRydW1IZWFkLnBvc2l0aW9uLnkgPSAwLjg4O1xuXG4gICAgY29uc3QgcmluZyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoMC43NSwgMC4wNSwgOCwgMjQpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6ICcjZmZiZTNiJywgZW1pc3NpdmU6ICcjZmZiZTNiJywgZW1pc3NpdmVJbnRlbnNpdHk6IDAuMzUgfSlcbiAgICApO1xuICAgIHJpbmcucm90YXRpb24ueCA9IE1hdGguUEkgLyAyO1xuICAgIHJpbmcucG9zaXRpb24ueSA9IDAuOTI7XG5cbiAgICB0aGlzLnJhaW5EcnVtR3JvdXAuYWRkKHBlZGVzdGFsLCBkcnVtSGVhZCwgcmluZyk7XG4gICAgdGhpcy5yYWluRHJ1bUdyb3VwLnBvc2l0aW9uLnNldChSQUlOX0RSVU1fUE9TLngsIHksIFJBSU5fRFJVTV9QT1Mueik7XG4gICAgdGhpcy5ncm91cC5hZGQodGhpcy5yYWluRHJ1bUdyb3VwKTtcbiAgfVxuXG4gIHByaXZhdGUgaXNGbG9yYVNwb3RDbGVhcih4OiBudW1iZXIsIHo6IG51bWJlciwgbWluU3BlY0Rpc3QgPSAzLjUpOiBib29sZWFuIHtcbiAgICBpZiAoTWF0aC5oeXBvdCh4IC0gQkFMTE9PTl9QQUQueCwgeiAtIEJBTExPT05fUEFELnopIDwgQkFMTE9PTl9QQUQucmFkaXVzICsgMi42KSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKE1hdGguaHlwb3QoeCAtIFJBSU5fRFJVTV9QT1MueCwgeiAtIFJBSU5fRFJVTV9QT1MueikgPCAzLjgpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoTWF0aC5oeXBvdCh4IC0gLTExLCB6IC0gLTQuNSkgPCA0LjApIHJldHVybiBmYWxzZTsgLy8gUGxheWVyIHNwYXduXG4gICAgZm9yIChjb25zdCBbc3gsIHN6XSBvZiBPYmplY3QudmFsdWVzKFNQRUNJTUVOX1BMQUNFTUVOVFMpKSB7XG4gICAgICBpZiAoTWF0aC5oeXBvdCh4IC0gc3gsIHogLSBzeikgPCBtaW5TcGVjRGlzdCkgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVDb3ZlRmxvcmFBbmRDb3JhbHMoY2xpZmZNZXNoZXM6IFRIUkVFLk1lc2hbXSk6IHZvaWQge1xuICAgIC8vIDEuIFRhbGwsIGN1cnZlZCBzaG9yZWxpbmUgY29jb251dCBwYWxtcyB3aXRoIGZlYXRoZXJ5IGFyY2hpbmcgZnJvbmRzXG4gICAgLy8gTGVhbmluZyBncmFjZWZ1bGx5IHRvd2FyZCB0aGUgdHVycXVvaXNlIGxhZ29vblxuICAgIGNvbnN0IHBhbG1TcG90czogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXIsIGJvb2xlYW4sIG51bWJlcl0+ID0gW1xuICAgICAgLy8gW3gsIHosIHNjYWxlLCB1c2VTdHJvbmdMZWFuLCBhbmdsZUppdHRlcl1cbiAgICAgIFstMjguMCwgNC4yLCAxLjA4LCB0cnVlLCAwLjE1XSxcbiAgICAgIFstMjIuNSwgLTAuMiwgMC45OCwgZmFsc2UsIC0wLjIyXSxcbiAgICAgIFstMTYuOCwgLTEuNiwgMS4wNCwgdHJ1ZSwgMC4yOF0sXG4gICAgICBbLTE0LjIsIC05LjgsIDEuMDYsIGZhbHNlLCAtMC4xOF0sXG4gICAgICBbLTYuOCwgLTguNCwgMS4xMiwgdHJ1ZSwgMC4xMl0sXG4gICAgICBbMS4yLCAtNy4yLCAxLjA0LCBmYWxzZSwgLTAuMjVdLFxuICAgICAgWzUuOCwgLTkuNSwgMS4xMCwgdHJ1ZSwgMC4xOF0sXG4gICAgICBbMTEuOCwgLTEzLjIsIDEuMDIsIGZhbHNlLCAtMC4xNF0sXG4gICAgICBbMjcuOCwgMi4yLCAxLjA4LCB0cnVlLCAtMC4yMF0sXG4gICAgICBbMjkuNiwgLTYuMiwgMS4xNCwgZmFsc2UsIDAuMjJdLFxuICAgICAgWy0yOS44LCAtOS4yLCAxLjEyLCB0cnVlLCAtMC4xNV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFt4LCB6LCBzYywgc3Ryb25nTGVhbiwgaml0dGVyXSBvZiBwYWxtU3BvdHMpIHtcbiAgICAgIGlmICghdGhpcy5pc0Zsb3JhU3BvdENsZWFyKHgsIHosIDMuMCkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgbW9kZWxQYXRoID0gc3Ryb25nTGVhbiA/ICdhc3NldHMvbW9kZWxzL3BhbG1fdHJlZV9sZWFuLmdsYicgOiAnYXNzZXRzL21vZGVscy9wYWxtX3RyZWUuZ2xiJztcbiAgICAgIGNvbnN0IHBhbG0gPSB0aGlzLmNsb25lVGVtcGxhdGUobW9kZWxQYXRoKTtcbiAgICAgIHBhbG0uc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgIC8vIExlYW4gdG93YXJkIGxhZ29vbiBjZW50ZXIgKDAsIDE0KVxuICAgICAgY29uc3QgZHggPSAwIC0geDtcbiAgICAgIGNvbnN0IGR6ID0gMTQgLSB6O1xuICAgICAgcGFsbS5yb3RhdGlvbi55ID0gTWF0aC5hdGFuMigtZHosIGR4KSArIGppdHRlcjtcbiAgICAgIHBhbG0ucG9zaXRpb24uc2V0KHgsIGdldFRlcnJhaW5IZWlnaHQoeCwgeikgLSAwLjE2LCB6KTtcbiAgICAgIHBhbG0udHJhdmVyc2UoKGMpID0+IHtcbiAgICAgICAgaWYgKChjIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgICAgIGMucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZ3JvdXAuYWRkKHBhbG0pO1xuICAgIH1cblxuICAgIC8vIDIuIERlbnNlIGNsdXN0ZXJzIG9mIHJvdW5kZWQsIG11bHRpLWxheWVyZWQgdHJvcGljYWwgcmFpbmZvcmVzdCBjYW5vcHkgdHJlZXMgaW4gdGhlIGNvdmUgaW50ZXJpb3JcbiAgICBjb25zdCByYWluZm9yZXN0Q2x1c3RlcnM6IEFycmF5PFtudW1iZXIsIG51bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgIC8vIFtjeCwgY3osIHRyZWVDb3VudCwgc3ByZWFkUmFkaXVzXVxuICAgICAgWy0zMSwgLTE1LCAzLCA0LjJdLFxuICAgICAgWy0yOSwgLTI1LCAzLCA0LjRdLFxuICAgICAgWy0yNiwgLTM0LCA0LCA0LjhdLFxuICAgICAgWy0xOCwgLTM1LCAzLCA0LjVdLFxuICAgICAgWy0xMCwgLTM0LCA0LCA0LjhdLFxuICAgICAgWy0yLCAtMzYsIDMsIDQuNl0sXG4gICAgICBbNywgLTM1LCA0LCA0LjhdLFxuICAgICAgWzE2LCAtMzUsIDQsIDQuOF0sXG4gICAgICBbMjUsIC0zMiwgMywgNC42XSxcbiAgICAgIFszMSwgLTI0LCAzLCA0LjVdLFxuICAgICAgWzMwLCAtMTQsIDMsIDQuMl0sXG4gICAgICBbMzMsIC00LCAyLCAzLjVdLFxuICAgICAgWy0yMSwgLTExLCAyLCAzLjRdLFxuICAgICAgWy0xMSwgLTIwLCAyLCAzLjRdLFxuICAgICAgWy0xLCAtMTUsIDIsIDMuNl0sXG4gICAgICBbNiwgLTE0LCAyLCAzLjVdLFxuICAgICAgWzE1LCAtMTcsIDIsIDMuNV0sXG4gICAgICBbLTE5LCAtMjgsIDIsIDMuNl0sXG4gICAgICBbLTYsIC0yNiwgMiwgMy42XSxcbiAgICAgIFs3LCAtMjYsIDIsIDMuNl0sXG4gICAgICBbMjAsIC0yNywgMiwgMy41XSxcbiAgICBdO1xuXG4gICAgY29uc3QgcGxhY2VkUmFpbmZvcmVzdDogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXTtcbiAgICByYWluZm9yZXN0Q2x1c3RlcnMuZm9yRWFjaCgoW2N4LCBjeiwgY291bnQsIHNwcmVhZF0sIGNJZHgpID0+IHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSBjSWR4ICogMS43ICsgKGkgLyBjb3VudCkgKiBNYXRoLlBJICogMiArIDAuMzU7XG4gICAgICAgIGNvbnN0IHIgPSBpID09PSAwID8gc3ByZWFkICogMC4yNSA6IHNwcmVhZCAqICgwLjY1ICsgKGkgJSAyKSAqIDAuMjgpO1xuICAgICAgICBjb25zdCB0eCA9IGN4ICsgTWF0aC5jb3MoYW5nKSAqIHI7XG4gICAgICAgIGNvbnN0IHR6ID0gY3ogKyBNYXRoLnNpbihhbmcpICogcjtcbiAgICAgICAgaWYgKCF0aGlzLmlzRmxvcmFTcG90Q2xlYXIodHgsIHR6LCAzLjYpKSBjb250aW51ZTtcbiAgICAgICAgaWYgKHBsYWNlZFJhaW5mb3Jlc3Quc29tZSgoW3B4LCBwel0pID0+IE1hdGguaHlwb3QodHggLSBweCwgdHogLSBweikgPCA0LjEpKSBjb250aW51ZTtcblxuICAgICAgICBwbGFjZWRSYWluZm9yZXN0LnB1c2goW3R4LCB0el0pO1xuICAgICAgICBjb25zdCB1c2VUYWxsID0gKGNJZHggKyBpKSAlIDIgPT09IDE7XG4gICAgICAgIGNvbnN0IHRyZWUgPSB0aGlzLmNsb25lVGVtcGxhdGUoXG4gICAgICAgICAgdXNlVGFsbCA/ICdhc3NldHMvbW9kZWxzL3JhaW5mb3Jlc3RfdHJlZV9iLmdsYicgOiAnYXNzZXRzL21vZGVscy9yYWluZm9yZXN0X3RyZWVfYS5nbGInXG4gICAgICAgICk7XG4gICAgICAgIGNvbnN0IHNjID0gMC44OCArICgoY0lkeCAqIDcgKyBpICogMykgJSA1KSAqIDAuMDk7XG4gICAgICAgIHRyZWUuc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgICAgdHJlZS5yb3RhdGlvbi55ID0gKGNJZHggKiAyLjEgKyBpICogMS40KSAlIChNYXRoLlBJICogMik7XG4gICAgICAgIHRyZWUucG9zaXRpb24uc2V0KHR4LCBnZXRUZXJyYWluSGVpZ2h0KHR4LCB0eikgLSAwLjIyLCB0eik7XG4gICAgICAgIHRyZWUudHJhdmVyc2UoKGMpID0+IHtcbiAgICAgICAgICBpZiAoKGMgYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgICBjLnJlY2VpdmVTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmdyb3VwLmFkZCh0cmVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIDMuIEJ1c2h5IHRyb3BpY2FsIHNocnVicyBjbGluZ2luZyB0byBsaW1lc3RvbmUgY2xpZmYgdXBwZXIgcmltc1xuICAgIGlmIChjbGlmZk1lc2hlcy5sZW5ndGggPiAwKSB7XG4gICAgICBjbGlmZk1lc2hlcy5mb3JFYWNoKChtKSA9PiBtLnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpKTtcbiAgICAgIGNvbnN0IHJheWNhc3RlciA9IG5ldyBUSFJFRS5SYXljYXN0ZXIoKTtcbiAgICAgIGNvbnN0IHJheU9yaWdpbiA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgICBjb25zdCByYXlUYXJnZXQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAgICAgY29uc3QgcmF5RGlyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICAgIGNvbnN0IG5vcm1hbE1hdCA9IG5ldyBUSFJFRS5NYXRyaXgzKCk7XG4gICAgICBjb25zdCB3b3JsZE5vcm1hbCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG5cbiAgICAgIEtBUlNUX0ZPUk1BVElPTlMuZm9yRWFjaCgoW2N4LCBjeiwgcngsIHJ5LCByel0sIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBjbGlmZk1lc2ggPSBjbGlmZk1lc2hlc1tpZHhdO1xuICAgICAgICBpZiAoIWNsaWZmTWVzaCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBiYXNlWSA9IGdldFRlcnJhaW5IZWlnaHQoY3gsIGN6KSAtIDIuMDtcbiAgICAgICAgLy8gUHJpbWFyeSBmYWNpbmcgYW5nbGUgdG93YXJkIGNvdmUgY2VudGVyICgwLCAyKVxuICAgICAgICBjb25zdCBjb3ZlQW5nbGUgPSBNYXRoLmF0YW4yKDIgLSBjeiwgMCAtIGN4KTtcbiAgICAgICAgbm9ybWFsTWF0LmdldE5vcm1hbE1hdHJpeChjbGlmZk1lc2gubWF0cml4V29ybGQpO1xuXG4gICAgICAgIC8vIFRvcC1lZGdlIGJ1c2h5IGNsaWZmIHNocnVicyAoNyBhcm91bmQgY292ZS1mYWNpbmcgdXBwZXIgcmltKVxuICAgICAgICBmb3IgKGxldCBzID0gMDsgcyA8IDc7IHMrKykge1xuICAgICAgICAgIGNvbnN0IG9mZnNldEFuZyA9ICgocyAtIDMpIC8gMy4yKSAqIDIuMTUgKyBNYXRoLnNpbihpZHggKiAyLjMgKyBzKSAqIDAuMTQ7XG4gICAgICAgICAgY29uc3QgYW5nID0gY292ZUFuZ2xlICsgb2Zmc2V0QW5nO1xuICAgICAgICAgIGNvbnN0IG91dFggPSBNYXRoLmNvcyhhbmcpO1xuICAgICAgICAgIGNvbnN0IG91dFogPSBNYXRoLnNpbihhbmcpO1xuXG4gICAgICAgICAgcmF5T3JpZ2luLnNldChjeCArIG91dFggKiByeCAqIDEuNDUsIGJhc2VZICsgcnkgKiAwLjkwLCBjeiArIG91dFogKiByeiAqIDEuNDUpO1xuICAgICAgICAgIHJheVRhcmdldC5zZXQoY3gsIGJhc2VZICsgcnkgKiAwLjc0LCBjeik7XG4gICAgICAgICAgcmF5RGlyLmNvcHkocmF5VGFyZ2V0KS5zdWIocmF5T3JpZ2luKS5ub3JtYWxpemUoKTtcbiAgICAgICAgICByYXljYXN0ZXIuc2V0KHJheU9yaWdpbiwgcmF5RGlyKTtcblxuICAgICAgICAgIGNvbnN0IGhpdHMgPSByYXljYXN0ZXIuaW50ZXJzZWN0T2JqZWN0KGNsaWZmTWVzaCwgZmFsc2UpO1xuICAgICAgICAgIGlmIChoaXRzLmxlbmd0aCA+IDAgJiYgaGl0c1swXS5wb2ludC55ID4gMi41KSB7XG4gICAgICAgICAgICBjb25zdCBoaXQgPSBoaXRzWzBdO1xuICAgICAgICAgICAgaWYgKGhpdC5mYWNlKSB7XG4gICAgICAgICAgICAgIHdvcmxkTm9ybWFsLmNvcHkoaGl0LmZhY2Uubm9ybWFsKS5hcHBseU1hdHJpeDMobm9ybWFsTWF0KS5ub3JtYWxpemUoKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHdvcmxkTm9ybWFsLnNldChvdXRYLCAwLjIsIG91dFopLm5vcm1hbGl6ZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29uc3Qgc2hydWIgPSB0aGlzLmNsb25lVGVtcGxhdGUoJ2Fzc2V0cy9tb2RlbHMvY2xpZmZfc2hydWIuZ2xiJyk7XG4gICAgICAgICAgICBjb25zdCBzYyA9IDEuMzUgKyAoKGlkeCArIHMpICUgMykgKiAwLjI4O1xuICAgICAgICAgICAgc2hydWIuc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgICAgICAgIHNocnViLnBvc2l0aW9uLmNvcHkoaGl0LnBvaW50KS5hZGRTY2FsZWRWZWN0b3Iod29ybGROb3JtYWwsIC0wLjM0KTtcbiAgICAgICAgICAgIHNocnViLnJvdGF0aW9uLnkgPSBNYXRoLmF0YW4yKHdvcmxkTm9ybWFsLngsIHdvcmxkTm9ybWFsLnopO1xuICAgICAgICAgICAgc2hydWIudHJhdmVyc2UoKGMpID0+IHtcbiAgICAgICAgICAgICAgaWYgKChjIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgICAgICAgICAgIGMuY2FzdFNoYWRvdyA9IGZhbHNlO1xuICAgICAgICAgICAgICAgIGMucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHRoaXMuZ3JvdXAuYWRkKHNocnViKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIDQuIEx1c2ggc2VhIGZhbiBjb3JhbHMgYWNyb3NzIHRoZSB0dXJxdW9pc2UgcmVlZlxuICAgIGNvbnN0IGZhblNwb3RzOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyLCBzdHJpbmddPiA9IFtcbiAgICAgIFstMTYsIDE0LCAxLjEsIDAuNCwgJyNmZjZiNzgnXSxcbiAgICAgIFstOSwgMTksIDEuMywgMS42LCAnI2ZmOGU1MyddLFxuICAgICAgWy0yLCAxNSwgMS4wLCAyLjUsICcjZmY1ZDllJ10sXG4gICAgICBbNSwgMjIsIDEuMzUsIDAuOSwgJyMzMmQ5YzgnXSxcbiAgICAgIFsxMiwgMTYsIDEuMiwgMy4xLCAnI2ZmNmI3OCddLFxuICAgICAgWzE4LCAyNCwgMS4yNSwgMS4yLCAnI2IwN2NmZiddLFxuICAgICAgWy0xOSwgMjUsIDEuNCwgMi4yLCAnI2ZmOWY0MyddLFxuICAgICAgWy01LCAyNywgMS4yLCAwLjEsICcjZmY1ZDllJ10sXG4gICAgICBbOCwgMjksIDEuMywgNC4wLCAnI2ZmNmI3OCddLFxuICAgICAgWzAsIDIxLCAxLjE1LCAxLjksICcjNDhkYmZiJ10sXG4gICAgICBbLTEzLCAyOSwgMS4xLCAwLjcsICcjZmY3ZjUwJ10sXG4gICAgICBbMTUsIDE5LCAxLjA1LCAyLjgsICcjMmVkNTczJ10sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFt4LCB6LCBzYywgcm90LCBoZXhdIG9mIGZhblNwb3RzKSB7XG4gICAgICBjb25zdCBmYW4gPSB0aGlzLmNsb25lVGVtcGxhdGUoJ2Fzc2V0cy9tb2RlbHMvc2VhX2Zhbi5nbGInKTtcbiAgICAgIGZhbi5zY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgZmFuLnJvdGF0aW9uLnkgPSByb3Q7XG4gICAgICBmYW4ucG9zaXRpb24uc2V0KHgsIGdldFRlcnJhaW5IZWlnaHQoeCwgeikgLSAwLjA4LCB6KTtcbiAgICAgIGZhbi50cmF2ZXJzZSgoYykgPT4ge1xuICAgICAgICBpZiAoKGMgYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgY29uc3QgbWF0ID0gKChjIGFzIFRIUkVFLk1lc2gpLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKS5jbG9uZSgpO1xuICAgICAgICAgIG1hdC5jb2xvci5zZXQoaGV4KTtcbiAgICAgICAgICAoYyBhcyBUSFJFRS5NZXNoKS5tYXRlcmlhbCA9IG1hdDtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmdyb3VwLmFkZChmYW4pO1xuICAgIH1cblxuICAgIC8vIDUuIFRyb3BpY2FsIGp1bmdsZSBmZXJucyAmIGZsb3dlcmluZyBncm91bmQgY292ZXJcbiAgICBjb25zdCBmZXJuU3BvdHM6IEFycmF5PFtudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICBbLTIwLCAtMTMsIDEuMl0sXG4gICAgICBbLTExLCAtMTYsIDEuMF0sXG4gICAgICBbLTMsIC0xOSwgMS4zXSxcbiAgICAgIFs2LCAtMTgsIDEuMTVdLFxuICAgICAgWzE0LCAtMTksIDEuMjVdLFxuICAgICAgWy0yNCwgLTI2LCAxLjM1XSxcbiAgICAgIFstMTIsIC0zMCwgMS4yXSxcbiAgICAgIFszLCAtMzEsIDEuNF0sXG4gICAgICBbMjEsIC0yOCwgMS4yNV0sXG4gICAgICBbLTYsIC0yNCwgMS4xXSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgW3gsIHosIHNjXSBvZiBmZXJuU3BvdHMpIHtcbiAgICAgIGNvbnN0IGZlcm4gPSB0aGlzLmNsb25lVGVtcGxhdGUoJ2Fzc2V0cy9tb2RlbHMvdHJvcGljYWxfZmVybi5nbGInKTtcbiAgICAgIGZlcm4uc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgIGZlcm4ucm90YXRpb24ueSA9IHggKiAwLjc7XG4gICAgICBmZXJuLnBvc2l0aW9uLnNldCh4LCBnZXRUZXJyYWluSGVpZ2h0KHgsIHopIC0gMC4wNiwgeik7XG4gICAgICB0aGlzLmdyb3VwLmFkZChmZXJuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlU3BlY2ltZW5zKCk6IHZvaWQge1xuICAgIFNQRUNJTUVOX0RFRlMuZm9yRWFjaCgoZGVmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IFt4LCB6XSA9IFNQRUNJTUVOX1BMQUNFTUVOVFNbZGVmLmlkXTtcbiAgICAgIGNvbnN0IHkgPSBnZXRUZXJyYWluSGVpZ2h0KHgsIHopO1xuICAgICAgY29uc3Qgcm9vdCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgICAgcm9vdC5wb3NpdGlvbi5zZXQoeCwgeSwgeik7XG5cbiAgICAgIGNvbnN0IGRpc2d1aXNlR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGNvbnN0IHNwZWNpbWVuTWVzaCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuXG4gICAgICBpZiAoZGVmLmtpbmQgPT09ICdteWNvcmFsJykge1xuICAgICAgICAvLyBTdXJyb3VuZGVkIGJ5IGRlY295IHNlYSBmYW5zICsgZGlzdGluY3QgbXljb3JhbCBtb3JwaG9sb2d5IG1lc2hcbiAgICAgICAgY29uc3QgbW9kZWwgPSB0aGlzLmNsb25lVGVtcGxhdGUoZGVmLm1vZGVsRmlsZSB8fCAnYXNzZXRzL21vZGVscy9teWNvcmFsX3RydWUuZ2xiJyk7XG4gICAgICAgIG1vZGVsLnNjYWxlLnNldFNjYWxhcigxLjI1KTtcbiAgICAgICAgc3BlY2ltZW5NZXNoLmFkZChtb2RlbCk7XG5cbiAgICAgICAgY29uc3QgZmFuQSA9IHRoaXMuY2xvbmVUZW1wbGF0ZSgnYXNzZXRzL21vZGVscy9zZWFfZmFuLmdsYicpO1xuICAgICAgICBmYW5BLnNjYWxlLnNldFNjYWxhcigwLjk1KTtcbiAgICAgICAgZmFuQS5wb3NpdGlvbi5zZXQoLTAuNTUsIC0wLjA1LCAwLjI1KTtcbiAgICAgICAgZmFuQS5yb3RhdGlvbi55ID0gMC43O1xuICAgICAgICBjb25zdCBmYW5CID0gdGhpcy5jbG9uZVRlbXBsYXRlKCdhc3NldHMvbW9kZWxzL3NlYV9mYW4uZ2xiJyk7XG4gICAgICAgIGZhbkIuc2NhbGUuc2V0U2NhbGFyKDAuODUpO1xuICAgICAgICBmYW5CLnBvc2l0aW9uLnNldCgwLjUsIC0wLjA1LCAtMC4yKTtcbiAgICAgICAgZmFuQi5yb3RhdGlvbi55ID0gLTAuOTtcbiAgICAgICAgZGlzZ3Vpc2VHcm91cC5hZGQoZmFuQSwgZmFuQik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBMYW5kIHNwb3JlIGRpc2d1aXNlZCBpbiBmZXJuIC8gZmxvd2VyIC8gbWFnaWMgbXVzaHJvb21cbiAgICAgICAgY29uc3QgaG9zdFBhdGggPVxuICAgICAgICAgIGRlZi5oYWJpdGF0ID09PSAnbXVzaHJvb20nXG4gICAgICAgICAgICA/ICdhc3NldHMvbW9kZWxzL21hZ2ljX211c2hyb29tLmdsYidcbiAgICAgICAgICAgIDogJ2Fzc2V0cy9tb2RlbHMvdHJvcGljYWxfZmVybi5nbGInO1xuICAgICAgICBjb25zdCBob3N0ID0gdGhpcy5jbG9uZVRlbXBsYXRlKGhvc3RQYXRoKTtcbiAgICAgICAgaG9zdC5zY2FsZS5zZXRTY2FsYXIoZGVmLmhhYml0YXQgPT09ICdtdXNocm9vbScgPyAxLjM1IDogMS4yNSk7XG4gICAgICAgIGRpc2d1aXNlR3JvdXAuYWRkKGhvc3QpO1xuXG4gICAgICAgIC8vIEdsb3dpbmcgc3BvcmUgY2x1c3RlciBvcmIvY2FwIGF0b3Agb3IgbmVzdGxlZCBpbnNpZGUgaG9zdFxuICAgICAgICBjb25zdCBzcG9yZU9yYiA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICAgIG5ldyBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5KDAuMjgsIDEpLFxuICAgICAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICAgICAgICBjb2xvcjogZGVmLnRpbnRIZXgsXG4gICAgICAgICAgICBlbWlzc2l2ZTogZGVmLnRpbnRIZXgsXG4gICAgICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC42NSxcbiAgICAgICAgICAgIHJvdWdobmVzczogMC4yNSxcbiAgICAgICAgICB9KVxuICAgICAgICApO1xuICAgICAgICBzcG9yZU9yYi5wb3NpdGlvbi5zZXQoMCwgZGVmLmhhYml0YXQgPT09ICdtdXNocm9vbScgPyAxLjE1IDogMC43MiwgMCk7XG4gICAgICAgIHNwZWNpbWVuTWVzaC5hZGQoc3BvcmVPcmIpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjU1LCAwLjc0LCAyNCk7XG4gICAgICByaW5nR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGNvbnN0IHJpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogZGVmLnRpbnRIZXgsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjU1LFxuICAgICAgfSk7XG4gICAgICBjb25zdCBiZWFjb25SaW5nID0gbmV3IFRIUkVFLk1lc2gocmluZ0dlbywgcmluZ01hdCk7XG4gICAgICBiZWFjb25SaW5nLnBvc2l0aW9uLnkgPSAwLjA4O1xuXG4gICAgICBjb25zdCBiZWFjb25MaWdodCA9IG5ldyBUSFJFRS5Qb2ludExpZ2h0KG5ldyBUSFJFRS5Db2xvcihkZWYudGludEhleCksIDEuNCwgNy41LCAxLjgpO1xuICAgICAgYmVhY29uTGlnaHQucG9zaXRpb24uc2V0KDAsIDEuMCwgMCk7XG5cbiAgICAgIHJvb3QuYWRkKGRpc2d1aXNlR3JvdXAsIHNwZWNpbWVuTWVzaCwgYmVhY29uUmluZywgYmVhY29uTGlnaHQpO1xuICAgICAgdGhpcy5ncm91cC5hZGQocm9vdCk7XG5cbiAgICAgIHRoaXMuc3BlY2ltZW5zLnB1c2goe1xuICAgICAgICB1aWQ6IGRlZi5pZCxcbiAgICAgICAgZGVmLFxuICAgICAgICBxdWVzdGlvbkluZGV4OiBpZHggJSBkZWYucXVlc3Rpb25zLmxlbmd0aCxcbiAgICAgICAgY29sbGVjdGVkOiBmYWxzZSxcbiAgICAgICAgc3RvbGVuQnlDcmFiQ291bnQ6IDAsXG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHosXG4gICAgICAgIGJhc2VYOiB4LFxuICAgICAgICBiYXNlWjogeixcbiAgICAgICAgZ3JvdXA6IHJvb3QsXG4gICAgICAgIGJlYWNvblJpbmcsXG4gICAgICAgIGJlYWNvbkxpZ2h0LFxuICAgICAgICBkaXNndWlzZUdyb3VwLFxuICAgICAgICBzcGVjaW1lbk1lc2gsXG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ3JhYlN0ZWFsKHNwZWM6IFNwZWNpbWVuVmlzdWFsKTogdm9pZCB7XG4gICAgLy8gQ3JhYiBzY3VycmllcyBpbiBmcm9tIG9mZnNldCwgZ3JhYnMgJiByZWxvY2F0ZXMgc3BlY2ltZW4gbmVhcmJ5IVxuICAgIGNvbnN0IGFuZ2xlID0gKHNwZWMuc3RvbGVuQnlDcmFiQ291bnQgKyAxKSAqIDEuOTtcbiAgICBjb25zdCBuZXdYID0gc3BlYy5iYXNlWCArIE1hdGguY29zKGFuZ2xlKSAqIDQuMjtcbiAgICBjb25zdCBuZXdaID0gc3BlYy5iYXNlWiArIE1hdGguc2luKGFuZ2xlKSAqIDQuMjtcbiAgICBjb25zdCBuZXdZID0gZ2V0VGVycmFpbkhlaWdodChuZXdYLCBuZXdaKTtcblxuICAgIHRoaXMuYWN0aXZlU3RlYWxDcmFiLnN0YXJ0UG9zLnNldChzcGVjLnggKyAzLjIsIHNwZWMueSwgc3BlYy56ICsgMi40KTtcbiAgICB0aGlzLmFjdGl2ZVN0ZWFsQ3JhYi50YXJnZXRQb3Muc2V0KG5ld1gsIG5ld1ksIG5ld1opO1xuICAgIHRoaXMuYWN0aXZlU3RlYWxDcmFiLnRpbWVyID0gMDtcbiAgICB0aGlzLmFjdGl2ZVN0ZWFsQ3JhYi5hY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuY3JhYkdyb3VwLnBvc2l0aW9uLmNvcHkodGhpcy5hY3RpdmVTdGVhbENyYWIuc3RhcnRQb3MpO1xuICAgIHRoaXMuY3JhYkdyb3VwLnZpc2libGUgPSB0cnVlO1xuXG4gICAgc3BlYy54ID0gbmV3WDtcbiAgICBzcGVjLnkgPSBuZXdZO1xuICAgIHNwZWMueiA9IG5ld1o7XG4gICAgc3BlYy5ncm91cC5wb3NpdGlvbi5zZXQobmV3WCwgbmV3WSwgbmV3Wik7XG4gICAgc3BlYy5zdG9sZW5CeUNyYWJDb3VudCArPSAxO1xuICAgIC8vIFJvdGF0ZSB0byBhIG5ldyBxdWVzdGlvbiBwcm9tcHQgaWYgdGhpcyBzcG9yZSBoYXMgbXVsdGlwbGUgcHJvbXB0cyFcbiAgICBzcGVjLnF1ZXN0aW9uSW5kZXggPSAoc3BlYy5xdWVzdGlvbkluZGV4ICsgMSkgJSBzcGVjLmRlZi5xdWVzdGlvbnMubGVuZ3RoO1xuICB9XG5cbiAgcHVibGljIHJlc2V0QWxsU3BlY2ltZW5zKCk6IHZvaWQge1xuICAgIHRoaXMuc3BlY2ltZW5zLmZvckVhY2goKHMsIGlkeCkgPT4ge1xuICAgICAgcy5jb2xsZWN0ZWQgPSBmYWxzZTtcbiAgICAgIHMuc3RvbGVuQnlDcmFiQ291bnQgPSAwO1xuICAgICAgcy5xdWVzdGlvbkluZGV4ID0gaWR4ICUgcy5kZWYucXVlc3Rpb25zLmxlbmd0aDtcbiAgICAgIHMueCA9IHMuYmFzZVg7XG4gICAgICBzLnogPSBzLmJhc2VaO1xuICAgICAgcy55ID0gZ2V0VGVycmFpbkhlaWdodChzLngsIHMueik7XG4gICAgICBzLmdyb3VwLnBvc2l0aW9uLnNldChzLngsIHMueSwgcy56KTtcbiAgICAgIHMuYmVhY29uUmluZy52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHMuYmVhY29uTGlnaHQuaW50ZW5zaXR5ID0gMS40O1xuICAgICAgcy5zcGVjaW1lbk1lc2gudmlzaWJsZSA9IHRydWU7XG4gICAgfSk7XG4gICAgdGhpcy5iYWxsb29uR3JvdXAucG9zaXRpb24uc2V0KEJBTExPT05fUEFELngsIEJBTExPT05fUEFELnkgKyAwLjA1LCBCQUxMT09OX1BBRC56KTtcbiAgICB0aGlzLmJhbGxvb25Hcm91cC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBkdDogbnVtYmVyLFxuICAgIHJhaW5GYWN0b3I6IG51bWJlcixcbiAgICBsZW5zQWN0aXZlOiBib29sZWFuLFxuICAgIHBoYXNlOiAxIHwgMiB8IDMsXG4gICAgYmFsbG9vbkxpZnRvZmZUOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgLy8gTGVucyB2aWV3bW9kZWwgYm9iICYgcmFpc2UgYW5pbWF0aW9uXG4gICAgY29uc3QgdGFyZ2V0WSA9IGxlbnNBY3RpdmUgPyAtMC4xOCA6IC0wLjMyO1xuICAgIGNvbnN0IHRhcmdldFggPSBsZW5zQWN0aXZlID8gMC4xOCA6IDAuMzY7XG4gICAgY29uc3QgdGFyZ2V0WiA9IGxlbnNBY3RpdmUgPyAtMC40NCA6IC0wLjUyO1xuICAgIHRoaXMubGVuc1ZpZXdNb2RlbC5wb3NpdGlvbi5sZXJwKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjMoXG4gICAgICAgIHRhcmdldFggKyBNYXRoLnNpbih0aW1lICogMi4yKSAqIDAuMDA1LFxuICAgICAgICB0YXJnZXRZICsgTWF0aC5jb3ModGltZSAqIDMuMSkgKiAwLjAwNixcbiAgICAgICAgdGFyZ2V0WlxuICAgICAgKSxcbiAgICAgIE1hdGgubWluKDEsIGR0ICogMTApXG4gICAgKTtcblxuICAgIC8vIFJhaW4gZHJ1bSBib2JcbiAgICBjb25zdCBkcnVtUmluZyA9IHRoaXMucmFpbkRydW1Hcm91cC5jaGlsZHJlblsyXTtcbiAgICBpZiAoZHJ1bVJpbmcpIHtcbiAgICAgIGRydW1SaW5nLnJvdGF0aW9uLnogPSB0aW1lICogMS40O1xuICAgIH1cblxuICAgIC8vIFNwZWNpbWVuIGFuaW1hdGlvbnMgJiByYWluLXNwcm91dGluZyB2aXNpYmlsaXR5XG4gICAgZm9yIChjb25zdCBzcGVjIG9mIHRoaXMuc3BlY2ltZW5zKSB7XG4gICAgICBpZiAoc3BlYy5jb2xsZWN0ZWQpIHtcbiAgICAgICAgc3BlYy5iZWFjb25SaW5nLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgc3BlYy5iZWFjb25MaWdodC5pbnRlbnNpdHkgPSAwO1xuICAgICAgICBzcGVjLnNwZWNpbWVuTWVzaC5zY2FsZS5sZXJwKG5ldyBUSFJFRS5WZWN0b3IzKDAuMDEsIDAuMDEsIDAuMDEpLCBNYXRoLm1pbigxLCBkdCAqIDgpKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHJhaW5SZWFkeSA9ICFzcGVjLmRlZi5yZXF1aXJlc1JhaW4gfHwgcmFpbkZhY3RvciA+IDAuNDU7XG4gICAgICBjb25zdCB0YXJnZXRTY2FsZSA9IHJhaW5SZWFkeSA/IChsZW5zQWN0aXZlID8gMS4xOCA6IDEuMCkgOiAwLjI1O1xuICAgICAgc3BlYy5zcGVjaW1lbk1lc2guc2NhbGUubGVycChcbiAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjModGFyZ2V0U2NhbGUsIHRhcmdldFNjYWxlLCB0YXJnZXRTY2FsZSksXG4gICAgICAgIE1hdGgubWluKDEsIGR0ICogNilcbiAgICAgICk7XG4gICAgICBzcGVjLnNwZWNpbWVuTWVzaC5yb3RhdGlvbi55ID0gTWF0aC5zaW4odGltZSAqIDEuMiArIHNwZWMueCkgKiAwLjI1O1xuXG4gICAgICAvLyBQdWxzZSBoaWdobGlnaHQgcmluZyBicmlnaHRlciB3aGVuIGxlbnMgaXMgYWN0aXZlIG9yIHBoYXNlIG1hdGNoZXNcbiAgICAgIGNvbnN0IHBoYXNlTWF0Y2ggPVxuICAgICAgICAocGhhc2UgPT09IDEgJiYgc3BlYy5kZWYua2luZCA9PT0gJ215Y29yYWwnKSB8fFxuICAgICAgICAocGhhc2UgPj0gMiAmJiBzcGVjLmRlZi5raW5kID09PSAnc3BvcmUnKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGltZSAqIDMuOCArIHNwZWMueCk7XG4gICAgICBzcGVjLmJlYWNvblJpbmcuc2NhbGUuc2V0U2NhbGFyKDAuOTIgKyBwdWxzZSAqIDAuMTYgKyAobGVuc0FjdGl2ZSA/IDAuMTUgOiAwKSk7XG4gICAgICBjb25zdCByaW5nTWF0ID0gc3BlYy5iZWFjb25SaW5nLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICAgICAgcmluZ01hdC5vcGFjaXR5ID0gcmFpblJlYWR5ID8gKGxlbnNBY3RpdmUgPyAwLjkyIDogcGhhc2VNYXRjaCA/IDAuNjUgOiAwLjMpIDogMC4xODtcbiAgICAgIHNwZWMuYmVhY29uTGlnaHQuaW50ZW5zaXR5ID0gcmFpblJlYWR5ID8gKGxlbnNBY3RpdmUgPyAyLjYgOiAxLjMgKyBwdWxzZSAqIDAuNSkgOiAwLjI1O1xuICAgIH1cblxuICAgIC8vIFBsYXlmdWwgY3JhYiB0aGVmdCBzY3VycnkgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuYWN0aXZlU3RlYWxDcmFiLmFjdGl2ZSkge1xuICAgICAgdGhpcy5hY3RpdmVTdGVhbENyYWIudGltZXIgKz0gZHQ7XG4gICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgdGhpcy5hY3RpdmVTdGVhbENyYWIudGltZXIgLyB0aGlzLmFjdGl2ZVN0ZWFsQ3JhYi5kdXJhdGlvbik7XG4gICAgICB0aGlzLmNyYWJHcm91cC5wb3NpdGlvbi5sZXJwVmVjdG9ycyhcbiAgICAgICAgdGhpcy5hY3RpdmVTdGVhbENyYWIuc3RhcnRQb3MsXG4gICAgICAgIHRoaXMuYWN0aXZlU3RlYWxDcmFiLnRhcmdldFBvcyxcbiAgICAgICAgdFxuICAgICAgKTtcbiAgICAgIHRoaXMuY3JhYkdyb3VwLnBvc2l0aW9uLnkgKz0gTWF0aC5hYnMoTWF0aC5zaW4odCAqIE1hdGguUEkgKiA2KSkgKiAwLjIyO1xuICAgICAgdGhpcy5jcmFiR3JvdXAucm90YXRpb24ueSA9IE1hdGguc2luKHQgKiAyOCkgKiAwLjI4O1xuICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICB0aGlzLmFjdGl2ZVN0ZWFsQ3JhYi5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jcmFiR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFtYmllbnQgc2hvcmVsaW5lIGNyYWJzIHNjdXR0bGluZyBzaWRld2F5c1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmFtYmllbnRDcmFicykge1xuICAgICAgY29uc3Qgc3ggPSBjLmN4ICsgTWF0aC5zaW4odGltZSAqIDAuOSArIGMucGhhc2UpICogMi4yO1xuICAgICAgY29uc3Qgc3ogPSBjLmN6ICsgTWF0aC5jb3ModGltZSAqIDAuNDUgKyBjLnBoYXNlKSAqIDAuNjtcbiAgICAgIGMubWVzaC5wb3NpdGlvbi5zZXQoc3gsIGdldFRlcnJhaW5IZWlnaHQoc3gsIHN6KSwgc3opO1xuICAgICAgYy5tZXNoLnJvdGF0aW9uLnkgPSBNYXRoLmNvcyh0aW1lICogMC45ICsgYy5waGFzZSkgPiAwID8gMC4yIDogLTAuMjtcbiAgICB9XG5cbiAgICAvLyBHaWFudCBNdXNocm9vbSBIb3QtQWlyIEJhbGxvb24gZ2VudGxlIGhvdmVyIHdoZW4gdW5sb2NrZWQgLyBkcmFtYXRpYyBsaWZ0b2ZmIVxuICAgIGlmIChiYWxsb29uTGlmdG9mZlQgPiAwKSB7XG4gICAgICBjb25zdCBsaWZ0ID0gTWF0aC5wb3coYmFsbG9vbkxpZnRvZmZULCAxLjM1KSAqIDM0O1xuICAgICAgdGhpcy5iYWxsb29uR3JvdXAucG9zaXRpb24uc2V0KFxuICAgICAgICBCQUxMT09OX1BBRC54ICsgTWF0aC5zaW4oYmFsbG9vbkxpZnRvZmZUICogMykgKiAxLjQsXG4gICAgICAgIEJBTExPT05fUEFELnkgKyAwLjA1ICsgbGlmdCxcbiAgICAgICAgQkFMTE9PTl9QQUQueiArIGJhbGxvb25MaWZ0b2ZmVCAqIDEwXG4gICAgICApO1xuICAgICAgdGhpcy5iYWxsb29uR3JvdXAucm90YXRpb24ueSA9IGJhbGxvb25MaWZ0b2ZmVCAqIDAuOTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iYWxsb29uR3JvdXAucG9zaXRpb24ueSA9IEJBTExPT05fUEFELnkgKyAwLjA1ICsgTWF0aC5zaW4odGltZSAqIDEuMykgKiAwLjEyO1xuICAgICAgdGhpcy5iYWxsb29uR3JvdXAucm90YXRpb24ueSA9IE1hdGguc2luKHRpbWUgKiAwLjQpICogMC4wODtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBNeWNvcmFsR2FtZSB9IGZyb20gJy4vR2FtZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgZXZlbiBpZiBmb250IHJlYWRpbmVzcyBjaGVjayBmYWlsc1xuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBpZiAoIWNhbnZhcyB8fCAhdWlSb290KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNnYW1lLWNhbnZhcyBvciAjdWktcm9vdCcpO1xuICB9XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBNeWNvcmFsR2FtZShjYW52YXMsIHVpUm9vdCk7XG4gIGF3YWl0IGdhbWUuaW5pdCgpO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFVQSxLQUFDLFdBQVc7QUFFVjtBQVNBLFVBQUlBLGdCQUFlLFdBQVc7QUFDNUIsYUFBSyxLQUFLO0FBQUEsTUFDWjtBQUNBLE1BQUFBLGNBQWEsWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFLdkIsTUFBTSxXQUFXO0FBQ2YsY0FBSSxPQUFPLFFBQVFDO0FBR25CLGVBQUssV0FBVztBQUdoQixlQUFLLGtCQUFrQixDQUFDO0FBQ3hCLGVBQUssZ0JBQWdCO0FBR3JCLGVBQUssVUFBVSxDQUFDO0FBQ2hCLGVBQUssU0FBUyxDQUFDO0FBQ2YsZUFBSyxTQUFTO0FBQ2QsZUFBSyxVQUFVO0FBQ2YsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxhQUFjLE9BQU8sV0FBVyxlQUFlLE9BQU8sWUFBYSxPQUFPLFlBQVk7QUFHM0YsZUFBSyxhQUFhO0FBQ2xCLGVBQUssVUFBVTtBQUNmLGVBQUssZ0JBQWdCO0FBQ3JCLGVBQUssY0FBYztBQUNuQixlQUFLLE1BQU07QUFHWCxlQUFLLGFBQWE7QUFHbEIsZUFBSyxPQUFPO0FBRVosaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBT0EsUUFBUSxTQUFTLEtBQUs7QUFDcEIsY0FBSSxPQUFPLFFBQVFBO0FBQ25CLGdCQUFNLFdBQVcsR0FBRztBQUdwQixjQUFJLENBQUMsS0FBSyxLQUFLO0FBQ2IsOEJBQWtCO0FBQUEsVUFDcEI7QUFFQSxjQUFJLE9BQU8sUUFBUSxlQUFlLE9BQU8sS0FBSyxPQUFPLEdBQUc7QUFDdEQsaUJBQUssVUFBVTtBQUdmLGdCQUFJLEtBQUssUUFBUTtBQUNmLHFCQUFPO0FBQUEsWUFDVDtBQUdBLGdCQUFJLEtBQUssZUFBZTtBQUN0QixtQkFBSyxXQUFXLEtBQUssZUFBZSxLQUFLQSxRQUFPLElBQUksV0FBVztBQUFBLFlBQ2pFO0FBR0EscUJBQVMsSUFBRSxHQUFHLElBQUUsS0FBSyxPQUFPLFFBQVEsS0FBSztBQUN2QyxrQkFBSSxDQUFDLEtBQUssT0FBTyxDQUFDLEVBQUUsV0FBVztBQUU3QixvQkFBSSxNQUFNLEtBQUssT0FBTyxDQUFDLEVBQUUsYUFBYTtBQUd0Qyx5QkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUMvQixzQkFBSSxRQUFRLEtBQUssT0FBTyxDQUFDLEVBQUUsV0FBVyxJQUFJLENBQUMsQ0FBQztBQUU1QyxzQkFBSSxTQUFTLE1BQU0sT0FBTztBQUN4QiwwQkFBTSxNQUFNLFNBQVMsTUFBTSxVQUFVO0FBQUEsa0JBQ3ZDO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQUEsWUFDRjtBQUVBLG1CQUFPO0FBQUEsVUFDVDtBQUVBLGlCQUFPLEtBQUs7QUFBQSxRQUNkO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLE1BQU0sU0FBUyxPQUFPO0FBQ3BCLGNBQUksT0FBTyxRQUFRQTtBQUduQixjQUFJLENBQUMsS0FBSyxLQUFLO0FBQ2IsOEJBQWtCO0FBQUEsVUFDcEI7QUFFQSxlQUFLLFNBQVM7QUFHZCxjQUFJLEtBQUssZUFBZTtBQUN0QixpQkFBSyxXQUFXLEtBQUssZUFBZSxRQUFRLElBQUksS0FBSyxTQUFTQSxRQUFPLElBQUksV0FBVztBQUFBLFVBQ3RGO0FBR0EsbUJBQVMsSUFBRSxHQUFHLElBQUUsS0FBSyxPQUFPLFFBQVEsS0FBSztBQUN2QyxnQkFBSSxDQUFDLEtBQUssT0FBTyxDQUFDLEVBQUUsV0FBVztBQUU3QixrQkFBSSxNQUFNLEtBQUssT0FBTyxDQUFDLEVBQUUsYUFBYTtBQUd0Qyx1QkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUMvQixvQkFBSSxRQUFRLEtBQUssT0FBTyxDQUFDLEVBQUUsV0FBVyxJQUFJLENBQUMsQ0FBQztBQUU1QyxvQkFBSSxTQUFTLE1BQU0sT0FBTztBQUN4Qix3QkFBTSxNQUFNLFFBQVMsUUFBUyxPQUFPLE1BQU07QUFBQSxnQkFDN0M7QUFBQSxjQUNGO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUtBLE1BQU0sV0FBVztBQUNmLGNBQUksT0FBTyxRQUFRQTtBQUduQixtQkFBUyxJQUFFLEdBQUcsSUFBRSxLQUFLLE9BQU8sUUFBUSxLQUFLO0FBQ3ZDLGlCQUFLLE9BQU8sQ0FBQyxFQUFFLEtBQUs7QUFBQSxVQUN0QjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFNQSxRQUFRLFdBQVc7QUFDakIsY0FBSSxPQUFPLFFBQVFBO0FBRW5CLG1CQUFTLElBQUUsS0FBSyxPQUFPLFNBQU8sR0FBRyxLQUFHLEdBQUcsS0FBSztBQUMxQyxpQkFBSyxPQUFPLENBQUMsRUFBRSxPQUFPO0FBQUEsVUFDeEI7QUFHQSxjQUFJLEtBQUssaUJBQWlCLEtBQUssT0FBTyxPQUFPLEtBQUssSUFBSSxVQUFVLGFBQWE7QUFDM0UsaUJBQUssSUFBSSxNQUFNO0FBQ2YsaUJBQUssTUFBTTtBQUNYLDhCQUFrQjtBQUFBLFVBQ3BCO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBT0EsUUFBUSxTQUFTLEtBQUs7QUFDcEIsa0JBQVEsUUFBUUEsU0FBUSxRQUFRLElBQUksUUFBUSxPQUFPLEVBQUUsQ0FBQztBQUFBLFFBQ3hEO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLFFBQVEsV0FBVztBQUNqQixjQUFJLE9BQU8sUUFBUUE7QUFHbkIsZUFBSyxRQUFRLEtBQUssTUFBTSxLQUFLLElBQUksU0FBUyxjQUFjO0FBR3hELGVBQUssYUFBYTtBQUdsQixjQUFJLENBQUMsS0FBSyxlQUFlO0FBRXZCLGdCQUFJLE9BQU8sVUFBVSxhQUFhO0FBQ2hDLGtCQUFJO0FBQ0Ysb0JBQUksT0FBTyxJQUFJLE1BQU07QUFHckIsb0JBQUksT0FBTyxLQUFLLHFCQUFxQixhQUFhO0FBQ2hELHVCQUFLLGdCQUFnQjtBQUFBLGdCQUN2QjtBQUFBLGNBQ0YsU0FBUSxHQUFHO0FBQ1QscUJBQUssVUFBVTtBQUFBLGNBQ2pCO0FBQUEsWUFDRixPQUFPO0FBQ0wsbUJBQUssVUFBVTtBQUFBLFlBQ2pCO0FBQUEsVUFDRjtBQUdBLGNBQUk7QUFDRixnQkFBSSxPQUFPLElBQUksTUFBTTtBQUNyQixnQkFBSSxLQUFLLE9BQU87QUFDZCxtQkFBSyxVQUFVO0FBQUEsWUFDakI7QUFBQSxVQUNGLFNBQVMsR0FBRztBQUFBLFVBQUM7QUFHYixjQUFJLENBQUMsS0FBSyxTQUFTO0FBQ2pCLGlCQUFLLGFBQWE7QUFBQSxVQUNwQjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFNQSxjQUFjLFdBQVc7QUFDdkIsY0FBSSxPQUFPLFFBQVFBO0FBQ25CLGNBQUksWUFBWTtBQUdoQixjQUFJO0FBQ0Ysd0JBQWEsT0FBTyxVQUFVLGNBQWUsSUFBSSxNQUFNLElBQUk7QUFBQSxVQUM3RCxTQUFTLEtBQUs7QUFDWixtQkFBTztBQUFBLFVBQ1Q7QUFFQSxjQUFJLENBQUMsYUFBYSxPQUFPLFVBQVUsZ0JBQWdCLFlBQVk7QUFDN0QsbUJBQU87QUFBQSxVQUNUO0FBRUEsY0FBSSxXQUFXLFVBQVUsWUFBWSxhQUFhLEVBQUUsUUFBUSxRQUFRLEVBQUU7QUFHdEUsY0FBSSxLQUFLLEtBQUssYUFBYSxLQUFLLFdBQVcsWUFBWTtBQUN2RCxjQUFJLGFBQWEsR0FBRyxNQUFNLGFBQWE7QUFDdkMsY0FBSSxhQUFjLGNBQWMsU0FBUyxXQUFXLENBQUMsRUFBRSxNQUFNLEdBQUcsRUFBRSxDQUFDLEdBQUcsRUFBRSxJQUFJO0FBQzVFLGNBQUksY0FBYyxHQUFHLFFBQVEsUUFBUSxNQUFNLE1BQU0sR0FBRyxRQUFRLFFBQVEsTUFBTTtBQUMxRSxjQUFJLGdCQUFnQixHQUFHLE1BQU0saUJBQWlCO0FBQzlDLGNBQUksY0FBZSxlQUFlLGlCQUFpQixTQUFTLGNBQWMsQ0FBQyxHQUFHLEVBQUUsSUFBSTtBQUVwRixlQUFLLFVBQVU7QUFBQSxZQUNiLEtBQUssQ0FBQyxFQUFFLENBQUMsZUFBZSxZQUFZLFVBQVUsWUFBWSxZQUFZLEVBQUUsUUFBUSxRQUFRLEVBQUU7QUFBQSxZQUMxRixNQUFNLENBQUMsQ0FBQztBQUFBLFlBQ1IsTUFBTSxDQUFDLENBQUMsVUFBVSxZQUFZLDBCQUEwQixFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDNUUsS0FBSyxDQUFDLENBQUMsVUFBVSxZQUFZLDRCQUE0QixFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDN0UsS0FBSyxDQUFDLENBQUMsVUFBVSxZQUFZLDRCQUE0QixFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDN0UsS0FBSyxDQUFDLEVBQUUsVUFBVSxZQUFZLHVCQUF1QixLQUFLLFVBQVUsWUFBWSxXQUFXLEdBQUcsUUFBUSxRQUFRLEVBQUU7QUFBQSxZQUNoSCxLQUFLLENBQUMsQ0FBQyxVQUFVLFlBQVksWUFBWSxFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDN0QsS0FBSyxDQUFDLENBQUMsVUFBVSxZQUFZLGNBQWMsRUFBRSxRQUFRLFFBQVEsRUFBRTtBQUFBLFlBQy9ELEtBQUssQ0FBQyxFQUFFLFVBQVUsWUFBWSxjQUFjLEtBQUssVUFBVSxZQUFZLFlBQVksS0FBSyxVQUFVLFlBQVksWUFBWSxHQUFHLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDL0ksS0FBSyxDQUFDLEVBQUUsVUFBVSxZQUFZLGNBQWMsS0FBSyxVQUFVLFlBQVksWUFBWSxLQUFLLFVBQVUsWUFBWSxZQUFZLEdBQUcsUUFBUSxRQUFRLEVBQUU7QUFBQSxZQUMvSSxLQUFLLENBQUMsRUFBRSxVQUFVLFlBQVksY0FBYyxLQUFLLFVBQVUsWUFBWSxZQUFZLEtBQUssVUFBVSxZQUFZLFlBQVksR0FBRyxRQUFRLFFBQVEsRUFBRTtBQUFBLFlBQy9JLE1BQU0sQ0FBQyxFQUFFLENBQUMsZUFBZSxVQUFVLFlBQVksNkJBQTZCLEVBQUUsUUFBUSxRQUFRLEVBQUU7QUFBQSxZQUNoRyxNQUFNLENBQUMsRUFBRSxDQUFDLGVBQWUsVUFBVSxZQUFZLDZCQUE2QixFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDaEcsT0FBTyxDQUFDLENBQUMsVUFBVSxZQUFZLDBCQUEwQixFQUFFLFFBQVEsUUFBUSxFQUFFO0FBQUEsWUFDN0UsTUFBTSxDQUFDLEVBQUUsVUFBVSxZQUFZLGVBQWUsS0FBSyxVQUFVLFlBQVksYUFBYSxHQUFHLFFBQVEsUUFBUSxFQUFFO0FBQUEsVUFDN0c7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVFBLGNBQWMsV0FBVztBQUN2QixjQUFJLE9BQU8sUUFBUUE7QUFHbkIsY0FBSSxLQUFLLGtCQUFrQixDQUFDLEtBQUssS0FBSztBQUNwQztBQUFBLFVBQ0Y7QUFFQSxlQUFLLGlCQUFpQjtBQUN0QixlQUFLLGFBQWE7QUFLbEIsY0FBSSxDQUFDLEtBQUssbUJBQW1CLEtBQUssSUFBSSxlQUFlLE9BQU87QUFDMUQsaUJBQUssa0JBQWtCO0FBQ3ZCLGlCQUFLLE9BQU87QUFBQSxVQUNkO0FBSUEsZUFBSyxpQkFBaUIsS0FBSyxJQUFJLGFBQWEsR0FBRyxHQUFHLEtBQUs7QUFLdkQsY0FBSSxTQUFTLFNBQVMsR0FBRztBQU92QixtQkFBTyxLQUFLLGdCQUFnQixTQUFTLEtBQUssZUFBZTtBQUN2RCxrQkFBSTtBQUNGLG9CQUFJLFlBQVksSUFBSSxNQUFNO0FBSTFCLDBCQUFVLFlBQVk7QUFHdEIscUJBQUssbUJBQW1CLFNBQVM7QUFBQSxjQUNuQyxTQUFTQyxJQUFHO0FBQ1YscUJBQUssVUFBVTtBQUNmO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFHQSxxQkFBUyxJQUFFLEdBQUcsSUFBRSxLQUFLLE9BQU8sUUFBUSxLQUFLO0FBQ3ZDLGtCQUFJLENBQUMsS0FBSyxPQUFPLENBQUMsRUFBRSxXQUFXO0FBRTdCLG9CQUFJLE1BQU0sS0FBSyxPQUFPLENBQUMsRUFBRSxhQUFhO0FBR3RDLHlCQUFTLElBQUUsR0FBRyxJQUFFLElBQUksUUFBUSxLQUFLO0FBQy9CLHNCQUFJLFFBQVEsS0FBSyxPQUFPLENBQUMsRUFBRSxXQUFXLElBQUksQ0FBQyxDQUFDO0FBRTVDLHNCQUFJLFNBQVMsTUFBTSxTQUFTLENBQUMsTUFBTSxNQUFNLFdBQVc7QUFDbEQsMEJBQU0sTUFBTSxZQUFZO0FBQ3hCLDBCQUFNLE1BQU0sS0FBSztBQUFBLGtCQUNuQjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFHQSxpQkFBSyxZQUFZO0FBR2pCLGdCQUFJLFNBQVMsS0FBSyxJQUFJLG1CQUFtQjtBQUN6QyxtQkFBTyxTQUFTLEtBQUs7QUFDckIsbUJBQU8sUUFBUSxLQUFLLElBQUksV0FBVztBQUduQyxnQkFBSSxPQUFPLE9BQU8sVUFBVSxhQUFhO0FBQ3ZDLHFCQUFPLE9BQU8sQ0FBQztBQUFBLFlBQ2pCLE9BQU87QUFDTCxxQkFBTyxNQUFNLENBQUM7QUFBQSxZQUNoQjtBQUdBLGdCQUFJLE9BQU8sS0FBSyxJQUFJLFdBQVcsWUFBWTtBQUN6QyxtQkFBSyxJQUFJLE9BQU87QUFBQSxZQUNsQjtBQUdBLG1CQUFPLFVBQVUsV0FBVztBQUMxQixxQkFBTyxXQUFXLENBQUM7QUFHbkIsbUJBQUssaUJBQWlCO0FBR3RCLHVCQUFTLG9CQUFvQixjQUFjLFFBQVEsSUFBSTtBQUN2RCx1QkFBUyxvQkFBb0IsWUFBWSxRQUFRLElBQUk7QUFDckQsdUJBQVMsb0JBQW9CLFNBQVMsUUFBUSxJQUFJO0FBQ2xELHVCQUFTLG9CQUFvQixXQUFXLFFBQVEsSUFBSTtBQUdwRCx1QkFBU0MsS0FBRSxHQUFHQSxLQUFFLEtBQUssT0FBTyxRQUFRQSxNQUFLO0FBQ3ZDLHFCQUFLLE9BQU9BLEVBQUMsRUFBRSxNQUFNLFFBQVE7QUFBQSxjQUMvQjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBR0EsbUJBQVMsaUJBQWlCLGNBQWMsUUFBUSxJQUFJO0FBQ3BELG1CQUFTLGlCQUFpQixZQUFZLFFBQVEsSUFBSTtBQUNsRCxtQkFBUyxpQkFBaUIsU0FBUyxRQUFRLElBQUk7QUFDL0MsbUJBQVMsaUJBQWlCLFdBQVcsUUFBUSxJQUFJO0FBRWpELGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLG1CQUFtQixXQUFXO0FBQzVCLGNBQUksT0FBTyxRQUFRRjtBQUduQixjQUFJLEtBQUssZ0JBQWdCLFFBQVE7QUFDL0IsbUJBQU8sS0FBSyxnQkFBZ0IsSUFBSTtBQUFBLFVBQ2xDO0FBR0EsY0FBSSxXQUFXLElBQUksTUFBTSxFQUFFLEtBQUs7QUFDaEMsY0FBSSxZQUFZLE9BQU8sWUFBWSxnQkFBZ0Isb0JBQW9CLFdBQVcsT0FBTyxTQUFTLFNBQVMsYUFBYTtBQUN0SCxxQkFBUyxNQUFNLFdBQVc7QUFDeEIsc0JBQVEsS0FBSyx3RUFBd0U7QUFBQSxZQUN2RixDQUFDO0FBQUEsVUFDSDtBQUVBLGlCQUFPLElBQUksTUFBTTtBQUFBLFFBQ25CO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLG9CQUFvQixTQUFTLE9BQU87QUFDbEMsY0FBSSxPQUFPLFFBQVFBO0FBR25CLGNBQUksTUFBTSxXQUFXO0FBQ25CLGlCQUFLLGdCQUFnQixLQUFLLEtBQUs7QUFBQSxVQUNqQztBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLGNBQWMsV0FBVztBQUN2QixjQUFJLE9BQU87QUFFWCxjQUFJLENBQUMsS0FBSyxlQUFlLENBQUMsS0FBSyxPQUFPLE9BQU8sS0FBSyxJQUFJLFlBQVksZUFBZSxDQUFDQSxRQUFPLGVBQWU7QUFDdEc7QUFBQSxVQUNGO0FBR0EsbUJBQVMsSUFBRSxHQUFHLElBQUUsS0FBSyxPQUFPLFFBQVEsS0FBSztBQUN2QyxnQkFBSSxLQUFLLE9BQU8sQ0FBQyxFQUFFLFdBQVc7QUFDNUIsdUJBQVMsSUFBRSxHQUFHLElBQUUsS0FBSyxPQUFPLENBQUMsRUFBRSxRQUFRLFFBQVEsS0FBSztBQUNsRCxvQkFBSSxDQUFDLEtBQUssT0FBTyxDQUFDLEVBQUUsUUFBUSxDQUFDLEVBQUUsU0FBUztBQUN0Qyx5QkFBTztBQUFBLGdCQUNUO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBRUEsY0FBSSxLQUFLLGVBQWU7QUFDdEIseUJBQWEsS0FBSyxhQUFhO0FBQUEsVUFDakM7QUFHQSxlQUFLLGdCQUFnQixXQUFXLFdBQVc7QUFDekMsZ0JBQUksQ0FBQyxLQUFLLGFBQWE7QUFDckI7QUFBQSxZQUNGO0FBRUEsaUJBQUssZ0JBQWdCO0FBQ3JCLGlCQUFLLFFBQVE7QUFHYixnQkFBSSxtQkFBbUIsV0FBVztBQUNoQyxtQkFBSyxRQUFRO0FBRWIsa0JBQUksS0FBSyxxQkFBcUI7QUFDNUIsdUJBQU8sS0FBSztBQUNaLHFCQUFLLFlBQVk7QUFBQSxjQUNuQjtBQUFBLFlBQ0Y7QUFJQSxpQkFBSyxJQUFJLFFBQVEsRUFBRSxLQUFLLGtCQUFrQixnQkFBZ0I7QUFBQSxVQUM1RCxHQUFHLEdBQUs7QUFFUixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTUEsYUFBYSxXQUFXO0FBQ3RCLGNBQUksT0FBTztBQUVYLGNBQUksQ0FBQyxLQUFLLE9BQU8sT0FBTyxLQUFLLElBQUksV0FBVyxlQUFlLENBQUNBLFFBQU8sZUFBZTtBQUNoRjtBQUFBLFVBQ0Y7QUFFQSxjQUFJLEtBQUssVUFBVSxhQUFhLEtBQUssSUFBSSxVQUFVLGlCQUFpQixLQUFLLGVBQWU7QUFDdEYseUJBQWEsS0FBSyxhQUFhO0FBQy9CLGlCQUFLLGdCQUFnQjtBQUFBLFVBQ3ZCLFdBQVcsS0FBSyxVQUFVLGVBQWUsS0FBSyxVQUFVLGFBQWEsS0FBSyxJQUFJLFVBQVUsZUFBZTtBQUNyRyxpQkFBSyxJQUFJLE9BQU8sRUFBRSxLQUFLLFdBQVc7QUFDaEMsbUJBQUssUUFBUTtBQUdiLHVCQUFTLElBQUUsR0FBRyxJQUFFLEtBQUssT0FBTyxRQUFRLEtBQUs7QUFDdkMscUJBQUssT0FBTyxDQUFDLEVBQUUsTUFBTSxRQUFRO0FBQUEsY0FDL0I7QUFBQSxZQUNGLENBQUM7QUFFRCxnQkFBSSxLQUFLLGVBQWU7QUFDdEIsMkJBQWEsS0FBSyxhQUFhO0FBQy9CLG1CQUFLLGdCQUFnQjtBQUFBLFlBQ3ZCO0FBQUEsVUFDRixXQUFXLEtBQUssVUFBVSxjQUFjO0FBQ3RDLGlCQUFLLHNCQUFzQjtBQUFBLFVBQzdCO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRjtBQUdBLFVBQUlBLFVBQVMsSUFBSUQsY0FBYTtBQVM5QixVQUFJSSxRQUFPLFNBQVMsR0FBRztBQUNyQixZQUFJLE9BQU87QUFHWCxZQUFJLENBQUMsRUFBRSxPQUFPLEVBQUUsSUFBSSxXQUFXLEdBQUc7QUFDaEMsa0JBQVEsTUFBTSw0REFBNEQ7QUFDMUU7QUFBQSxRQUNGO0FBRUEsYUFBSyxLQUFLLENBQUM7QUFBQSxNQUNiO0FBQ0EsTUFBQUEsTUFBSyxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTWYsTUFBTSxTQUFTLEdBQUc7QUFDaEIsY0FBSSxPQUFPO0FBR1gsY0FBSSxDQUFDSCxRQUFPLEtBQUs7QUFDZiw4QkFBa0I7QUFBQSxVQUNwQjtBQUdBLGVBQUssWUFBWSxFQUFFLFlBQVk7QUFDL0IsZUFBSyxVQUFXLE9BQU8sRUFBRSxXQUFXLFdBQVksRUFBRSxTQUFTLENBQUMsRUFBRSxNQUFNO0FBQ3BFLGVBQUssU0FBUyxFQUFFLFNBQVM7QUFDekIsZUFBSyxTQUFTLEVBQUUsUUFBUTtBQUN4QixlQUFLLFFBQVEsRUFBRSxRQUFRO0FBQ3ZCLGVBQUssUUFBUSxFQUFFLFFBQVE7QUFDdkIsZUFBSyxXQUFZLE9BQU8sRUFBRSxZQUFZLGFBQWEsRUFBRSxZQUFZLGFBQWMsRUFBRSxVQUFVO0FBQzNGLGVBQUssUUFBUSxFQUFFLFFBQVE7QUFDdkIsZUFBSyxVQUFVLEVBQUUsVUFBVSxDQUFDO0FBQzVCLGVBQUssT0FBUSxPQUFPLEVBQUUsUUFBUSxXQUFZLEVBQUUsTUFBTSxDQUFDLEVBQUUsR0FBRztBQUN4RCxlQUFLLFVBQVUsRUFBRSxXQUFXLFNBQVksRUFBRSxTQUFTO0FBQ25ELGVBQUssT0FBTztBQUFBLFlBQ1YsUUFBUSxFQUFFLE9BQU8sRUFBRSxJQUFJLFNBQVMsRUFBRSxJQUFJLFNBQVM7QUFBQSxZQUMvQyxTQUFTLEVBQUUsT0FBTyxFQUFFLElBQUksVUFBVSxFQUFFLElBQUksVUFBVTtBQUFBLFlBQ2xELGlCQUFpQixFQUFFLE9BQU8sRUFBRSxJQUFJLGtCQUFrQixFQUFFLElBQUksa0JBQWtCO0FBQUEsVUFDNUU7QUFHQSxlQUFLLFlBQVk7QUFDakIsZUFBSyxTQUFTO0FBQ2QsZUFBSyxVQUFVLENBQUM7QUFDaEIsZUFBSyxhQUFhLENBQUM7QUFDbkIsZUFBSyxTQUFTLENBQUM7QUFDZixlQUFLLFlBQVk7QUFHakIsZUFBSyxTQUFTLEVBQUUsUUFBUSxDQUFDLEVBQUMsSUFBSSxFQUFFLE1BQUssQ0FBQyxJQUFJLENBQUM7QUFDM0MsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxlQUFlLEVBQUUsY0FBYyxDQUFDLEVBQUMsSUFBSSxFQUFFLFlBQVcsQ0FBQyxJQUFJLENBQUM7QUFDN0QsZUFBSyxlQUFlLEVBQUUsY0FBYyxDQUFDLEVBQUMsSUFBSSxFQUFFLFlBQVcsQ0FBQyxJQUFJLENBQUM7QUFDN0QsZUFBSyxXQUFXLEVBQUUsVUFBVSxDQUFDLEVBQUMsSUFBSSxFQUFFLFFBQU8sQ0FBQyxJQUFJLENBQUM7QUFDakQsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxZQUFZLEVBQUUsV0FBVyxDQUFDLEVBQUMsSUFBSSxFQUFFLFNBQVEsQ0FBQyxJQUFJLENBQUM7QUFDcEQsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxVQUFVLEVBQUUsU0FBUyxDQUFDLEVBQUMsSUFBSSxFQUFFLE9BQU0sQ0FBQyxJQUFJLENBQUM7QUFDOUMsZUFBSyxZQUFZLEVBQUUsV0FBVyxDQUFDLEVBQUMsSUFBSSxFQUFFLFNBQVEsQ0FBQyxJQUFJLENBQUM7QUFDcEQsZUFBSyxZQUFZLENBQUM7QUFHbEIsZUFBSyxZQUFZQSxRQUFPLGlCQUFpQixDQUFDLEtBQUs7QUFHL0MsY0FBSSxPQUFPQSxRQUFPLFFBQVEsZUFBZUEsUUFBTyxPQUFPQSxRQUFPLFlBQVk7QUFDeEUsWUFBQUEsUUFBTyxhQUFhO0FBQUEsVUFDdEI7QUFHQSxVQUFBQSxRQUFPLE9BQU8sS0FBSyxJQUFJO0FBR3ZCLGNBQUksS0FBSyxXQUFXO0FBQ2xCLGlCQUFLLE9BQU8sS0FBSztBQUFBLGNBQ2YsT0FBTztBQUFBLGNBQ1AsUUFBUSxXQUFXO0FBQ2pCLHFCQUFLLEtBQUs7QUFBQSxjQUNaO0FBQUEsWUFDRixDQUFDO0FBQUEsVUFDSDtBQUdBLGNBQUksS0FBSyxZQUFZLEtBQUssYUFBYSxRQUFRO0FBQzdDLGlCQUFLLEtBQUs7QUFBQSxVQUNaO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLE1BQU0sV0FBVztBQUNmLGNBQUksT0FBTztBQUNYLGNBQUksTUFBTTtBQUdWLGNBQUlBLFFBQU8sU0FBUztBQUNsQixpQkFBSyxNQUFNLGFBQWEsTUFBTSxtQkFBbUI7QUFDakQ7QUFBQSxVQUNGO0FBR0EsY0FBSSxPQUFPLEtBQUssU0FBUyxVQUFVO0FBQ2pDLGlCQUFLLE9BQU8sQ0FBQyxLQUFLLElBQUk7QUFBQSxVQUN4QjtBQUdBLG1CQUFTLElBQUUsR0FBRyxJQUFFLEtBQUssS0FBSyxRQUFRLEtBQUs7QUFDckMsZ0JBQUksS0FBSztBQUVULGdCQUFJLEtBQUssV0FBVyxLQUFLLFFBQVEsQ0FBQyxHQUFHO0FBRW5DLG9CQUFNLEtBQUssUUFBUSxDQUFDO0FBQUEsWUFDdEIsT0FBTztBQUVMLG9CQUFNLEtBQUssS0FBSyxDQUFDO0FBQ2pCLGtCQUFJLE9BQU8sUUFBUSxVQUFVO0FBQzNCLHFCQUFLLE1BQU0sYUFBYSxNQUFNLHdEQUF3RDtBQUN0RjtBQUFBLGNBQ0Y7QUFHQSxvQkFBTSwwQkFBMEIsS0FBSyxHQUFHO0FBQ3hDLGtCQUFJLENBQUMsS0FBSztBQUNSLHNCQUFNLGFBQWEsS0FBSyxJQUFJLE1BQU0sS0FBSyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0FBQUEsY0FDOUM7QUFFQSxrQkFBSSxLQUFLO0FBQ1Asc0JBQU0sSUFBSSxDQUFDLEVBQUUsWUFBWTtBQUFBLGNBQzNCO0FBQUEsWUFDRjtBQUdBLGdCQUFJLENBQUMsS0FBSztBQUNSLHNCQUFRLEtBQUssNEZBQTRGO0FBQUEsWUFDM0c7QUFHQSxnQkFBSSxPQUFPQSxRQUFPLE9BQU8sR0FBRyxHQUFHO0FBQzdCLG9CQUFNLEtBQUssS0FBSyxDQUFDO0FBQ2pCO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFFQSxjQUFJLENBQUMsS0FBSztBQUNSLGlCQUFLLE1BQU0sYUFBYSxNQUFNLDhDQUE4QztBQUM1RTtBQUFBLFVBQ0Y7QUFFQSxlQUFLLE9BQU87QUFDWixlQUFLLFNBQVM7QUFJZCxjQUFJLE9BQU8sU0FBUyxhQUFhLFlBQVksSUFBSSxNQUFNLEdBQUcsQ0FBQyxNQUFNLFNBQVM7QUFDeEUsaUJBQUssU0FBUztBQUNkLGlCQUFLLFlBQVk7QUFBQSxVQUNuQjtBQUdBLGNBQUlJLE9BQU0sSUFBSTtBQUdkLGNBQUksS0FBSyxXQUFXO0FBQ2xCLHVCQUFXLElBQUk7QUFBQSxVQUNqQjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBUUEsTUFBTSxTQUFTLFFBQVEsVUFBVTtBQUMvQixjQUFJLE9BQU87QUFDWCxjQUFJLEtBQUs7QUFHVCxjQUFJLE9BQU8sV0FBVyxVQUFVO0FBQzlCLGlCQUFLO0FBQ0wscUJBQVM7QUFBQSxVQUNYLFdBQVcsT0FBTyxXQUFXLFlBQVksS0FBSyxXQUFXLFlBQVksQ0FBQyxLQUFLLFFBQVEsTUFBTSxHQUFHO0FBRTFGLG1CQUFPO0FBQUEsVUFDVCxXQUFXLE9BQU8sV0FBVyxhQUFhO0FBRXhDLHFCQUFTO0FBSVQsZ0JBQUksQ0FBQyxLQUFLLFdBQVc7QUFDbkIsa0JBQUksTUFBTTtBQUNWLHVCQUFTLElBQUUsR0FBRyxJQUFFLEtBQUssUUFBUSxRQUFRLEtBQUs7QUFDeEMsb0JBQUksS0FBSyxRQUFRLENBQUMsRUFBRSxXQUFXLENBQUMsS0FBSyxRQUFRLENBQUMsRUFBRSxRQUFRO0FBQ3REO0FBQ0EsdUJBQUssS0FBSyxRQUFRLENBQUMsRUFBRTtBQUFBLGdCQUN2QjtBQUFBLGNBQ0Y7QUFFQSxrQkFBSSxRQUFRLEdBQUc7QUFDYix5QkFBUztBQUFBLGNBQ1gsT0FBTztBQUNMLHFCQUFLO0FBQUEsY0FDUDtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBR0EsY0FBSSxRQUFRLEtBQUssS0FBSyxXQUFXLEVBQUUsSUFBSSxLQUFLLGVBQWU7QUFHM0QsY0FBSSxDQUFDLE9BQU87QUFDVixtQkFBTztBQUFBLFVBQ1Q7QUFHQSxjQUFJLE1BQU0sQ0FBQyxRQUFRO0FBQ2pCLHFCQUFTLE1BQU0sV0FBVztBQUFBLFVBQzVCO0FBS0EsY0FBSSxLQUFLLFdBQVcsVUFBVTtBQUU1QixrQkFBTSxVQUFVO0FBR2hCLGtCQUFNLFNBQVM7QUFHZixnQkFBSSxVQUFVLE1BQU07QUFDcEIsaUJBQUssT0FBTyxLQUFLO0FBQUEsY0FDZixPQUFPO0FBQUEsY0FDUCxRQUFRLFdBQVc7QUFDakIscUJBQUssS0FBSyxPQUFPO0FBQUEsY0FDbkI7QUFBQSxZQUNGLENBQUM7QUFFRCxtQkFBTztBQUFBLFVBQ1Q7QUFHQSxjQUFJLE1BQU0sQ0FBQyxNQUFNLFNBQVM7QUFFeEIsZ0JBQUksQ0FBQyxVQUFVO0FBQ2IsbUJBQUssV0FBVyxNQUFNO0FBQUEsWUFDeEI7QUFFQSxtQkFBTyxNQUFNO0FBQUEsVUFDZjtBQUdBLGNBQUksS0FBSyxXQUFXO0FBQ2xCLFlBQUFKLFFBQU8sWUFBWTtBQUFBLFVBQ3JCO0FBR0EsY0FBSSxPQUFPLEtBQUssSUFBSSxHQUFHLE1BQU0sUUFBUSxJQUFJLE1BQU0sUUFBUSxLQUFLLFFBQVEsTUFBTSxFQUFFLENBQUMsSUFBSSxHQUFJO0FBQ3JGLGNBQUksV0FBVyxLQUFLLElBQUksSUFBSyxLQUFLLFFBQVEsTUFBTSxFQUFFLENBQUMsSUFBSSxLQUFLLFFBQVEsTUFBTSxFQUFFLENBQUMsS0FBSyxNQUFRLElBQUk7QUFDOUYsY0FBSSxVQUFXLFdBQVcsTUFBUSxLQUFLLElBQUksTUFBTSxLQUFLO0FBQ3RELGNBQUksUUFBUSxLQUFLLFFBQVEsTUFBTSxFQUFFLENBQUMsSUFBSTtBQUN0QyxjQUFJLFFBQVEsS0FBSyxRQUFRLE1BQU0sRUFBRSxDQUFDLElBQUksS0FBSyxRQUFRLE1BQU0sRUFBRSxDQUFDLEtBQUs7QUFDakUsZ0JBQU0sVUFBVTtBQUloQixnQkFBTSxTQUFTO0FBR2YsY0FBSSxZQUFZLFdBQVc7QUFDekIsa0JBQU0sVUFBVTtBQUNoQixrQkFBTSxRQUFRO0FBQ2Qsa0JBQU0sU0FBUztBQUNmLGtCQUFNLFFBQVE7QUFDZCxrQkFBTSxRQUFRLENBQUMsRUFBRSxNQUFNLFNBQVMsS0FBSyxRQUFRLE1BQU0sRUFBRSxDQUFDO0FBQUEsVUFDeEQ7QUFHQSxjQUFJLFFBQVEsTUFBTTtBQUNoQixpQkFBSyxPQUFPLEtBQUs7QUFDakI7QUFBQSxVQUNGO0FBR0EsY0FBSSxPQUFPLE1BQU07QUFDakIsY0FBSSxLQUFLLFdBQVc7QUFFbEIsZ0JBQUksZUFBZSxXQUFXO0FBQzVCLG1CQUFLLFlBQVk7QUFDakIsd0JBQVU7QUFDVixtQkFBSyxlQUFlLEtBQUs7QUFHekIsa0JBQUksTUFBTyxNQUFNLFVBQVUsS0FBSyxTQUFVLElBQUksTUFBTTtBQUNwRCxtQkFBSyxLQUFLLGVBQWUsS0FBS0EsUUFBTyxJQUFJLFdBQVc7QUFDcEQsb0JBQU0sYUFBYUEsUUFBTyxJQUFJO0FBRzlCLGtCQUFJLE9BQU8sS0FBSyxhQUFhLFVBQVUsYUFBYTtBQUNsRCxzQkFBTSxRQUFRLEtBQUssYUFBYSxZQUFZLEdBQUcsTUFBTSxLQUFLLElBQUksS0FBSyxhQUFhLFlBQVksR0FBRyxNQUFNLFFBQVE7QUFBQSxjQUMvRyxPQUFPO0FBQ0wsc0JBQU0sUUFBUSxLQUFLLGFBQWEsTUFBTSxHQUFHLE1BQU0sS0FBSyxJQUFJLEtBQUssYUFBYSxNQUFNLEdBQUcsTUFBTSxRQUFRO0FBQUEsY0FDbkc7QUFHQSxrQkFBSSxZQUFZLFVBQVU7QUFDeEIscUJBQUssV0FBVyxNQUFNLEdBQUcsSUFBSSxXQUFXLEtBQUssT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHLE9BQU87QUFBQSxjQUNoRjtBQUVBLGtCQUFJLENBQUMsVUFBVTtBQUNiLDJCQUFXLFdBQVc7QUFDcEIsdUJBQUssTUFBTSxRQUFRLE1BQU0sR0FBRztBQUM1Qix1QkFBSyxXQUFXO0FBQUEsZ0JBQ2xCLEdBQUcsQ0FBQztBQUFBLGNBQ047QUFBQSxZQUNGO0FBRUEsZ0JBQUlBLFFBQU8sVUFBVSxhQUFhQSxRQUFPLElBQUksVUFBVSxlQUFlO0FBQ3BFLDJCQUFhO0FBQUEsWUFDZixPQUFPO0FBQ0wsbUJBQUssWUFBWTtBQUdqQixtQkFBSyxLQUFLLFVBQVUsWUFBWTtBQUdoQyxtQkFBSyxZQUFZLE1BQU0sR0FBRztBQUFBLFlBQzVCO0FBQUEsVUFDRixPQUFPO0FBRUwsZ0JBQUksWUFBWSxXQUFXO0FBQ3pCLG1CQUFLLGNBQWM7QUFDbkIsbUJBQUssUUFBUSxNQUFNLFVBQVUsS0FBSyxVQUFVQSxRQUFPLFVBQVUsS0FBSztBQUNsRSxtQkFBSyxTQUFTLE1BQU0sVUFBVUEsUUFBTyxPQUFPO0FBQzVDLG1CQUFLLGVBQWUsTUFBTTtBQUcxQixrQkFBSTtBQUNGLG9CQUFJLE9BQU8sS0FBSyxLQUFLO0FBR3JCLG9CQUFJLFFBQVEsT0FBTyxZQUFZLGdCQUFnQixnQkFBZ0IsV0FBVyxPQUFPLEtBQUssU0FBUyxhQUFhO0FBRTFHLHVCQUFLLFlBQVk7QUFHakIsNEJBQVU7QUFHVix1QkFDRyxLQUFLLFdBQVc7QUFDZix5QkFBSyxZQUFZO0FBQ2pCLHlCQUFLLFlBQVk7QUFDakIsd0JBQUksQ0FBQyxVQUFVO0FBQ2IsMkJBQUssTUFBTSxRQUFRLE1BQU0sR0FBRztBQUFBLG9CQUM5QixPQUFPO0FBQ0wsMkJBQUssV0FBVztBQUFBLG9CQUNsQjtBQUFBLGtCQUNGLENBQUMsRUFDQSxNQUFNLFdBQVc7QUFDaEIseUJBQUssWUFBWTtBQUNqQix5QkFBSyxNQUFNLGFBQWEsTUFBTSxLQUFLLDZJQUMrQztBQUdsRiwwQkFBTSxTQUFTO0FBQ2YsMEJBQU0sVUFBVTtBQUFBLGtCQUNsQixDQUFDO0FBQUEsZ0JBQ0wsV0FBVyxDQUFDLFVBQVU7QUFDcEIsdUJBQUssWUFBWTtBQUNqQiw0QkFBVTtBQUNWLHVCQUFLLE1BQU0sUUFBUSxNQUFNLEdBQUc7QUFBQSxnQkFDOUI7QUFHQSxxQkFBSyxlQUFlLE1BQU07QUFHMUIsb0JBQUksS0FBSyxRQUFRO0FBQ2YsdUJBQUssTUFBTSxhQUFhLE1BQU0sS0FBSyw2SUFDK0M7QUFDbEY7QUFBQSxnQkFDRjtBQUdBLG9CQUFJLFdBQVcsZUFBZSxNQUFNLE9BQU87QUFDekMsdUJBQUssV0FBVyxNQUFNLEdBQUcsSUFBSSxXQUFXLEtBQUssT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHLE9BQU87QUFBQSxnQkFDaEYsT0FBTztBQUNMLHVCQUFLLFdBQVcsTUFBTSxHQUFHLElBQUksV0FBVztBQUV0Qyx5QkFBSyxPQUFPLEtBQUs7QUFHakIseUJBQUssb0JBQW9CLFNBQVMsS0FBSyxXQUFXLE1BQU0sR0FBRyxHQUFHLEtBQUs7QUFBQSxrQkFDckU7QUFDQSx1QkFBSyxpQkFBaUIsU0FBUyxLQUFLLFdBQVcsTUFBTSxHQUFHLEdBQUcsS0FBSztBQUFBLGdCQUNsRTtBQUFBLGNBQ0YsU0FBUyxLQUFLO0FBQ1oscUJBQUssTUFBTSxhQUFhLE1BQU0sS0FBSyxHQUFHO0FBQUEsY0FDeEM7QUFBQSxZQUNGO0FBR0EsZ0JBQUksS0FBSyxRQUFRLDBGQUEwRjtBQUN6RyxtQkFBSyxNQUFNLEtBQUs7QUFDaEIsbUJBQUssS0FBSztBQUFBLFlBQ1o7QUFHQSxnQkFBSSxxQkFBc0IsVUFBVSxPQUFPLFVBQVksQ0FBQyxLQUFLLGNBQWNBLFFBQU8sV0FBVztBQUM3RixnQkFBSSxLQUFLLGNBQWMsS0FBSyxvQkFBb0I7QUFDOUMsd0JBQVU7QUFBQSxZQUNaLE9BQU87QUFDTCxtQkFBSyxZQUFZO0FBQ2pCLG1CQUFLLFNBQVM7QUFFZCxrQkFBSSxXQUFXLFdBQVc7QUFDeEIscUJBQUssU0FBUztBQUdkLDBCQUFVO0FBR1YscUJBQUssb0JBQW9CQSxRQUFPLGVBQWUsVUFBVSxLQUFLO0FBQUEsY0FDaEU7QUFDQSxtQkFBSyxpQkFBaUJBLFFBQU8sZUFBZSxVQUFVLEtBQUs7QUFHM0QsbUJBQUssWUFBWSxNQUFNLEdBQUc7QUFBQSxZQUM1QjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTyxNQUFNO0FBQUEsUUFDZjtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLE9BQU8sU0FBUyxJQUFJO0FBQ2xCLGNBQUksT0FBTztBQUdYLGNBQUksS0FBSyxXQUFXLFlBQVksS0FBSyxXQUFXO0FBQzlDLGlCQUFLLE9BQU8sS0FBSztBQUFBLGNBQ2YsT0FBTztBQUFBLGNBQ1AsUUFBUSxXQUFXO0FBQ2pCLHFCQUFLLE1BQU0sRUFBRTtBQUFBLGNBQ2Y7QUFBQSxZQUNGLENBQUM7QUFFRCxtQkFBTztBQUFBLFVBQ1Q7QUFHQSxjQUFJLE1BQU0sS0FBSyxhQUFhLEVBQUU7QUFFOUIsbUJBQVMsSUFBRSxHQUFHLElBQUUsSUFBSSxRQUFRLEtBQUs7QUFFL0IsaUJBQUssWUFBWSxJQUFJLENBQUMsQ0FBQztBQUd2QixnQkFBSSxRQUFRLEtBQUssV0FBVyxJQUFJLENBQUMsQ0FBQztBQUVsQyxnQkFBSSxTQUFTLENBQUMsTUFBTSxTQUFTO0FBRTNCLG9CQUFNLFFBQVEsS0FBSyxLQUFLLElBQUksQ0FBQyxDQUFDO0FBQzlCLG9CQUFNLFlBQVk7QUFDbEIsb0JBQU0sVUFBVTtBQUdoQixtQkFBSyxVQUFVLElBQUksQ0FBQyxDQUFDO0FBRXJCLGtCQUFJLE1BQU0sT0FBTztBQUNmLG9CQUFJLEtBQUssV0FBVztBQUVsQixzQkFBSSxDQUFDLE1BQU0sTUFBTSxjQUFjO0FBQzdCO0FBQUEsa0JBQ0Y7QUFFQSxzQkFBSSxPQUFPLE1BQU0sTUFBTSxhQUFhLFNBQVMsYUFBYTtBQUN4RCwwQkFBTSxNQUFNLGFBQWEsUUFBUSxDQUFDO0FBQUEsa0JBQ3BDLE9BQU87QUFDTCwwQkFBTSxNQUFNLGFBQWEsS0FBSyxDQUFDO0FBQUEsa0JBQ2pDO0FBR0EsdUJBQUssYUFBYSxNQUFNLEtBQUs7QUFBQSxnQkFDL0IsV0FBVyxDQUFDLE1BQU0sTUFBTSxNQUFNLFFBQVEsS0FBSyxNQUFNLE1BQU0sYUFBYSxVQUFVO0FBQzVFLHdCQUFNLE1BQU0sTUFBTTtBQUFBLGdCQUNwQjtBQUFBLGNBQ0Y7QUFBQSxZQUNGO0FBR0EsZ0JBQUksQ0FBQyxVQUFVLENBQUMsR0FBRztBQUNqQixtQkFBSyxNQUFNLFNBQVMsUUFBUSxNQUFNLE1BQU0sSUFBSTtBQUFBLFlBQzlDO0FBQUEsVUFDRjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBUUEsTUFBTSxTQUFTLElBQUksVUFBVTtBQUMzQixjQUFJLE9BQU87QUFHWCxjQUFJLEtBQUssV0FBVyxZQUFZLEtBQUssV0FBVztBQUM5QyxpQkFBSyxPQUFPLEtBQUs7QUFBQSxjQUNmLE9BQU87QUFBQSxjQUNQLFFBQVEsV0FBVztBQUNqQixxQkFBSyxLQUFLLEVBQUU7QUFBQSxjQUNkO0FBQUEsWUFDRixDQUFDO0FBRUQsbUJBQU87QUFBQSxVQUNUO0FBR0EsY0FBSSxNQUFNLEtBQUssYUFBYSxFQUFFO0FBRTlCLG1CQUFTLElBQUUsR0FBRyxJQUFFLElBQUksUUFBUSxLQUFLO0FBRS9CLGlCQUFLLFlBQVksSUFBSSxDQUFDLENBQUM7QUFHdkIsZ0JBQUksUUFBUSxLQUFLLFdBQVcsSUFBSSxDQUFDLENBQUM7QUFFbEMsZ0JBQUksT0FBTztBQUVULG9CQUFNLFFBQVEsTUFBTSxVQUFVO0FBQzlCLG9CQUFNLFlBQVk7QUFDbEIsb0JBQU0sVUFBVTtBQUNoQixvQkFBTSxTQUFTO0FBR2YsbUJBQUssVUFBVSxJQUFJLENBQUMsQ0FBQztBQUVyQixrQkFBSSxNQUFNLE9BQU87QUFDZixvQkFBSSxLQUFLLFdBQVc7QUFFbEIsc0JBQUksTUFBTSxNQUFNLGNBQWM7QUFDNUIsd0JBQUksT0FBTyxNQUFNLE1BQU0sYUFBYSxTQUFTLGFBQWE7QUFDeEQsNEJBQU0sTUFBTSxhQUFhLFFBQVEsQ0FBQztBQUFBLG9CQUNwQyxPQUFPO0FBQ0wsNEJBQU0sTUFBTSxhQUFhLEtBQUssQ0FBQztBQUFBLG9CQUNqQztBQUdBLHlCQUFLLGFBQWEsTUFBTSxLQUFLO0FBQUEsa0JBQy9CO0FBQUEsZ0JBQ0YsV0FBVyxDQUFDLE1BQU0sTUFBTSxNQUFNLFFBQVEsS0FBSyxNQUFNLE1BQU0sYUFBYSxVQUFVO0FBQzVFLHdCQUFNLE1BQU0sY0FBYyxNQUFNLFVBQVU7QUFDMUMsd0JBQU0sTUFBTSxNQUFNO0FBR2xCLHNCQUFJLE1BQU0sTUFBTSxhQUFhLFVBQVU7QUFDckMseUJBQUssWUFBWSxNQUFNLEtBQUs7QUFBQSxrQkFDOUI7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFFQSxrQkFBSSxDQUFDLFVBQVU7QUFDYixxQkFBSyxNQUFNLFFBQVEsTUFBTSxHQUFHO0FBQUEsY0FDOUI7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBUUEsTUFBTSxTQUFTLE9BQU8sSUFBSTtBQUN4QixjQUFJLE9BQU87QUFHWCxjQUFJLEtBQUssV0FBVyxZQUFXLEtBQUssV0FBVztBQUM3QyxpQkFBSyxPQUFPLEtBQUs7QUFBQSxjQUNmLE9BQU87QUFBQSxjQUNQLFFBQVEsV0FBVztBQUNqQixxQkFBSyxLQUFLLE9BQU8sRUFBRTtBQUFBLGNBQ3JCO0FBQUEsWUFDRixDQUFDO0FBRUQsbUJBQU87QUFBQSxVQUNUO0FBR0EsY0FBSSxPQUFPLE9BQU8sYUFBYTtBQUM3QixnQkFBSSxPQUFPLFVBQVUsV0FBVztBQUM5QixtQkFBSyxTQUFTO0FBQUEsWUFDaEIsT0FBTztBQUNMLHFCQUFPLEtBQUs7QUFBQSxZQUNkO0FBQUEsVUFDRjtBQUdBLGNBQUksTUFBTSxLQUFLLGFBQWEsRUFBRTtBQUU5QixtQkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUUvQixnQkFBSSxRQUFRLEtBQUssV0FBVyxJQUFJLENBQUMsQ0FBQztBQUVsQyxnQkFBSSxPQUFPO0FBQ1Qsb0JBQU0sU0FBUztBQUdmLGtCQUFJLE1BQU0sV0FBVztBQUNuQixxQkFBSyxVQUFVLE1BQU0sR0FBRztBQUFBLGNBQzFCO0FBRUEsa0JBQUksS0FBSyxhQUFhLE1BQU0sT0FBTztBQUNqQyxzQkFBTSxNQUFNLEtBQUssZUFBZSxRQUFRLElBQUksTUFBTSxTQUFTQSxRQUFPLElBQUksV0FBVztBQUFBLGNBQ25GLFdBQVcsTUFBTSxPQUFPO0FBQ3RCLHNCQUFNLE1BQU0sUUFBUUEsUUFBTyxTQUFTLE9BQU87QUFBQSxjQUM3QztBQUVBLG1CQUFLLE1BQU0sUUFBUSxNQUFNLEdBQUc7QUFBQSxZQUM5QjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFVQSxRQUFRLFdBQVc7QUFDakIsY0FBSSxPQUFPO0FBQ1gsY0FBSSxPQUFPO0FBQ1gsY0FBSSxLQUFLO0FBR1QsY0FBSSxLQUFLLFdBQVcsR0FBRztBQUVyQixtQkFBTyxLQUFLO0FBQUEsVUFDZCxXQUFXLEtBQUssV0FBVyxLQUFLLEtBQUssV0FBVyxLQUFLLE9BQU8sS0FBSyxDQUFDLE1BQU0sYUFBYTtBQUVuRixnQkFBSSxNQUFNLEtBQUssYUFBYTtBQUM1QixnQkFBSSxRQUFRLElBQUksUUFBUSxLQUFLLENBQUMsQ0FBQztBQUMvQixnQkFBSSxTQUFTLEdBQUc7QUFDZCxtQkFBSyxTQUFTLEtBQUssQ0FBQyxHQUFHLEVBQUU7QUFBQSxZQUMzQixPQUFPO0FBQ0wsb0JBQU0sV0FBVyxLQUFLLENBQUMsQ0FBQztBQUFBLFlBQzFCO0FBQUEsVUFDRixXQUFXLEtBQUssVUFBVSxHQUFHO0FBQzNCLGtCQUFNLFdBQVcsS0FBSyxDQUFDLENBQUM7QUFDeEIsaUJBQUssU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFO0FBQUEsVUFDM0I7QUFHQSxjQUFJO0FBQ0osY0FBSSxPQUFPLFFBQVEsZUFBZSxPQUFPLEtBQUssT0FBTyxHQUFHO0FBRXRELGdCQUFJLEtBQUssV0FBVyxZQUFXLEtBQUssV0FBVztBQUM3QyxtQkFBSyxPQUFPLEtBQUs7QUFBQSxnQkFDZixPQUFPO0FBQUEsZ0JBQ1AsUUFBUSxXQUFXO0FBQ2pCLHVCQUFLLE9BQU8sTUFBTSxNQUFNLElBQUk7QUFBQSxnQkFDOUI7QUFBQSxjQUNGLENBQUM7QUFFRCxxQkFBTztBQUFBLFlBQ1Q7QUFHQSxnQkFBSSxPQUFPLE9BQU8sYUFBYTtBQUM3QixtQkFBSyxVQUFVO0FBQUEsWUFDakI7QUFHQSxpQkFBSyxLQUFLLGFBQWEsRUFBRTtBQUN6QixxQkFBUyxJQUFFLEdBQUcsSUFBRSxHQUFHLFFBQVEsS0FBSztBQUU5QixzQkFBUSxLQUFLLFdBQVcsR0FBRyxDQUFDLENBQUM7QUFFN0Isa0JBQUksT0FBTztBQUNULHNCQUFNLFVBQVU7QUFHaEIsb0JBQUksQ0FBQyxLQUFLLENBQUMsR0FBRztBQUNaLHVCQUFLLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxnQkFDdEI7QUFFQSxvQkFBSSxLQUFLLGFBQWEsTUFBTSxTQUFTLENBQUMsTUFBTSxRQUFRO0FBQ2xELHdCQUFNLE1BQU0sS0FBSyxlQUFlLEtBQUtBLFFBQU8sSUFBSSxXQUFXO0FBQUEsZ0JBQzdELFdBQVcsTUFBTSxTQUFTLENBQUMsTUFBTSxRQUFRO0FBQ3ZDLHdCQUFNLE1BQU0sU0FBUyxNQUFNQSxRQUFPLE9BQU87QUFBQSxnQkFDM0M7QUFFQSxxQkFBSyxNQUFNLFVBQVUsTUFBTSxHQUFHO0FBQUEsY0FDaEM7QUFBQSxZQUNGO0FBQUEsVUFDRixPQUFPO0FBQ0wsb0JBQVEsS0FBSyxLQUFLLFdBQVcsRUFBRSxJQUFJLEtBQUssUUFBUSxDQUFDO0FBQ2pELG1CQUFPLFFBQVEsTUFBTSxVQUFVO0FBQUEsVUFDakM7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFVQSxNQUFNLFNBQVMsTUFBTSxJQUFJLEtBQUssSUFBSTtBQUNoQyxjQUFJLE9BQU87QUFHWCxjQUFJLEtBQUssV0FBVyxZQUFZLEtBQUssV0FBVztBQUM5QyxpQkFBSyxPQUFPLEtBQUs7QUFBQSxjQUNmLE9BQU87QUFBQSxjQUNQLFFBQVEsV0FBVztBQUNqQixxQkFBSyxLQUFLLE1BQU0sSUFBSSxLQUFLLEVBQUU7QUFBQSxjQUM3QjtBQUFBLFlBQ0YsQ0FBQztBQUVELG1CQUFPO0FBQUEsVUFDVDtBQUdBLGlCQUFPLEtBQUssSUFBSSxLQUFLLElBQUksR0FBRyxXQUFXLElBQUksQ0FBQyxHQUFHLENBQUM7QUFDaEQsZUFBSyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsV0FBVyxFQUFFLENBQUMsR0FBRyxDQUFDO0FBQzVDLGdCQUFNLFdBQVcsR0FBRztBQUdwQixlQUFLLE9BQU8sTUFBTSxFQUFFO0FBR3BCLGNBQUksTUFBTSxLQUFLLGFBQWEsRUFBRTtBQUM5QixtQkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUUvQixnQkFBSSxRQUFRLEtBQUssV0FBVyxJQUFJLENBQUMsQ0FBQztBQUdsQyxnQkFBSSxPQUFPO0FBRVQsa0JBQUksQ0FBQyxJQUFJO0FBQ1AscUJBQUssVUFBVSxJQUFJLENBQUMsQ0FBQztBQUFBLGNBQ3ZCO0FBR0Esa0JBQUksS0FBSyxhQUFhLENBQUMsTUFBTSxRQUFRO0FBQ25DLG9CQUFJLGNBQWNBLFFBQU8sSUFBSTtBQUM3QixvQkFBSSxNQUFNLGNBQWUsTUFBTTtBQUMvQixzQkFBTSxVQUFVO0FBQ2hCLHNCQUFNLE1BQU0sS0FBSyxlQUFlLE1BQU0sV0FBVztBQUNqRCxzQkFBTSxNQUFNLEtBQUssd0JBQXdCLElBQUksR0FBRztBQUFBLGNBQ2xEO0FBRUEsbUJBQUssbUJBQW1CLE9BQU8sTUFBTSxJQUFJLEtBQUssSUFBSSxDQUFDLEdBQUcsT0FBTyxPQUFPLFdBQVc7QUFBQSxZQUNqRjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVdBLG9CQUFvQixTQUFTLE9BQU8sTUFBTSxJQUFJLEtBQUssSUFBSSxTQUFTO0FBQzlELGNBQUksT0FBTztBQUNYLGNBQUksTUFBTTtBQUNWLGNBQUksT0FBTyxLQUFLO0FBQ2hCLGNBQUksUUFBUSxLQUFLLElBQUksT0FBTyxJQUFJO0FBQ2hDLGNBQUksVUFBVSxLQUFLLElBQUksR0FBSSxRQUFRLElBQUssTUFBTSxRQUFRLEdBQUc7QUFDekQsY0FBSSxXQUFXLEtBQUssSUFBSTtBQUd4QixnQkFBTSxVQUFVO0FBR2hCLGdCQUFNLFlBQVksWUFBWSxXQUFXO0FBRXZDLGdCQUFJLFFBQVEsS0FBSyxJQUFJLElBQUksWUFBWTtBQUNyQyx1QkFBVyxLQUFLLElBQUk7QUFDcEIsbUJBQU8sT0FBTztBQUdkLGtCQUFNLEtBQUssTUFBTSxNQUFNLEdBQUcsSUFBSTtBQUc5QixnQkFBSSxPQUFPLEdBQUc7QUFDWixvQkFBTSxLQUFLLElBQUksSUFBSSxHQUFHO0FBQUEsWUFDeEIsT0FBTztBQUNMLG9CQUFNLEtBQUssSUFBSSxJQUFJLEdBQUc7QUFBQSxZQUN4QjtBQUdBLGdCQUFJLEtBQUssV0FBVztBQUNsQixvQkFBTSxVQUFVO0FBQUEsWUFDbEIsT0FBTztBQUNMLG1CQUFLLE9BQU8sS0FBSyxNQUFNLEtBQUssSUFBSTtBQUFBLFlBQ2xDO0FBR0EsZ0JBQUksU0FBUztBQUNYLG1CQUFLLFVBQVU7QUFBQSxZQUNqQjtBQUdBLGdCQUFLLEtBQUssUUFBUSxPQUFPLE1BQVEsS0FBSyxRQUFRLE9BQU8sSUFBSztBQUN4RCw0QkFBYyxNQUFNLFNBQVM7QUFDN0Isb0JBQU0sWUFBWTtBQUNsQixvQkFBTSxVQUFVO0FBQ2hCLG1CQUFLLE9BQU8sSUFBSSxNQUFNLEdBQUc7QUFDekIsbUJBQUssTUFBTSxRQUFRLE1BQU0sR0FBRztBQUFBLFlBQzlCO0FBQUEsVUFDRixHQUFHLE9BQU87QUFBQSxRQUNaO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFRQSxXQUFXLFNBQVMsSUFBSTtBQUN0QixjQUFJLE9BQU87QUFDWCxjQUFJLFFBQVEsS0FBSyxXQUFXLEVBQUU7QUFFOUIsY0FBSSxTQUFTLE1BQU0sV0FBVztBQUM1QixnQkFBSSxLQUFLLFdBQVc7QUFDbEIsb0JBQU0sTUFBTSxLQUFLLHNCQUFzQkEsUUFBTyxJQUFJLFdBQVc7QUFBQSxZQUMvRDtBQUVBLDBCQUFjLE1BQU0sU0FBUztBQUM3QixrQkFBTSxZQUFZO0FBQ2xCLGlCQUFLLE9BQU8sTUFBTSxTQUFTLEVBQUU7QUFDN0Isa0JBQU0sVUFBVTtBQUNoQixpQkFBSyxNQUFNLFFBQVEsRUFBRTtBQUFBLFVBQ3ZCO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBVUEsTUFBTSxXQUFXO0FBQ2YsY0FBSSxPQUFPO0FBQ1gsY0FBSSxPQUFPO0FBQ1gsY0FBSSxNQUFNLElBQUk7QUFHZCxjQUFJLEtBQUssV0FBVyxHQUFHO0FBRXJCLG1CQUFPLEtBQUs7QUFBQSxVQUNkLFdBQVcsS0FBSyxXQUFXLEdBQUc7QUFDNUIsZ0JBQUksT0FBTyxLQUFLLENBQUMsTUFBTSxXQUFXO0FBQ2hDLHFCQUFPLEtBQUssQ0FBQztBQUNiLG1CQUFLLFFBQVE7QUFBQSxZQUNmLE9BQU87QUFFTCxzQkFBUSxLQUFLLFdBQVcsU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFLENBQUM7QUFDN0MscUJBQU8sUUFBUSxNQUFNLFFBQVE7QUFBQSxZQUMvQjtBQUFBLFVBQ0YsV0FBVyxLQUFLLFdBQVcsR0FBRztBQUM1QixtQkFBTyxLQUFLLENBQUM7QUFDYixpQkFBSyxTQUFTLEtBQUssQ0FBQyxHQUFHLEVBQUU7QUFBQSxVQUMzQjtBQUdBLGNBQUksTUFBTSxLQUFLLGFBQWEsRUFBRTtBQUM5QixtQkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUMvQixvQkFBUSxLQUFLLFdBQVcsSUFBSSxDQUFDLENBQUM7QUFFOUIsZ0JBQUksT0FBTztBQUNULG9CQUFNLFFBQVE7QUFDZCxrQkFBSSxLQUFLLGFBQWEsTUFBTSxTQUFTLE1BQU0sTUFBTSxjQUFjO0FBQzdELHNCQUFNLE1BQU0sYUFBYSxPQUFPO0FBQ2hDLG9CQUFJLE1BQU07QUFDUix3QkFBTSxNQUFNLGFBQWEsWUFBWSxNQUFNLFVBQVU7QUFDckQsd0JBQU0sTUFBTSxhQUFhLFVBQVUsTUFBTTtBQUd6QyxzQkFBSSxLQUFLLFFBQVEsSUFBSSxDQUFDLENBQUMsR0FBRztBQUN4Qix5QkFBSyxNQUFNLElBQUksQ0FBQyxHQUFHLElBQUk7QUFDdkIseUJBQUssS0FBSyxJQUFJLENBQUMsR0FBRyxJQUFJO0FBQUEsa0JBQ3hCO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFVQSxNQUFNLFdBQVc7QUFDZixjQUFJLE9BQU87QUFDWCxjQUFJLE9BQU87QUFDWCxjQUFJLE1BQU07QUFHVixjQUFJLEtBQUssV0FBVyxHQUFHO0FBRXJCLGlCQUFLLEtBQUssUUFBUSxDQUFDLEVBQUU7QUFBQSxVQUN2QixXQUFXLEtBQUssV0FBVyxHQUFHO0FBRTVCLGdCQUFJLE1BQU0sS0FBSyxhQUFhO0FBQzVCLGdCQUFJLFFBQVEsSUFBSSxRQUFRLEtBQUssQ0FBQyxDQUFDO0FBQy9CLGdCQUFJLFNBQVMsR0FBRztBQUNkLG1CQUFLLFNBQVMsS0FBSyxDQUFDLEdBQUcsRUFBRTtBQUFBLFlBQzNCLE9BQU87QUFDTCxxQkFBTyxXQUFXLEtBQUssQ0FBQyxDQUFDO0FBQUEsWUFDM0I7QUFBQSxVQUNGLFdBQVcsS0FBSyxXQUFXLEdBQUc7QUFDNUIsbUJBQU8sV0FBVyxLQUFLLENBQUMsQ0FBQztBQUN6QixpQkFBSyxTQUFTLEtBQUssQ0FBQyxHQUFHLEVBQUU7QUFBQSxVQUMzQjtBQUdBLGNBQUk7QUFDSixjQUFJLE9BQU8sU0FBUyxVQUFVO0FBRTVCLGdCQUFJLEtBQUssV0FBVyxZQUFZLEtBQUssV0FBVztBQUM5QyxtQkFBSyxPQUFPLEtBQUs7QUFBQSxnQkFDZixPQUFPO0FBQUEsZ0JBQ1AsUUFBUSxXQUFXO0FBQ2pCLHVCQUFLLEtBQUssTUFBTSxNQUFNLElBQUk7QUFBQSxnQkFDNUI7QUFBQSxjQUNGLENBQUM7QUFFRCxxQkFBTztBQUFBLFlBQ1Q7QUFHQSxnQkFBSSxPQUFPLE9BQU8sYUFBYTtBQUM3QixtQkFBSyxRQUFRO0FBQUEsWUFDZjtBQUdBLGlCQUFLLEtBQUssYUFBYSxFQUFFO0FBQ3pCLHFCQUFTLElBQUUsR0FBRyxJQUFFLEdBQUcsUUFBUSxLQUFLO0FBRTlCLHNCQUFRLEtBQUssV0FBVyxHQUFHLENBQUMsQ0FBQztBQUU3QixrQkFBSSxPQUFPO0FBR1Qsb0JBQUksS0FBSyxRQUFRLEdBQUcsQ0FBQyxDQUFDLEdBQUc7QUFDdkIsd0JBQU0sWUFBWSxLQUFLLEtBQUssR0FBRyxDQUFDLENBQUM7QUFDakMsd0JBQU0sYUFBYSxLQUFLLFlBQVlBLFFBQU8sSUFBSSxjQUFjLE1BQU07QUFBQSxnQkFDckU7QUFDQSxzQkFBTSxRQUFRO0FBR2Qsb0JBQUksS0FBSyxhQUFhLE1BQU0sU0FBUyxNQUFNLE1BQU0sY0FBYztBQUM3RCx3QkFBTSxNQUFNLGFBQWEsYUFBYSxlQUFlLE1BQU1BLFFBQU8sSUFBSSxXQUFXO0FBQUEsZ0JBQ25GLFdBQVcsTUFBTSxPQUFPO0FBQ3RCLHdCQUFNLE1BQU0sZUFBZTtBQUFBLGdCQUM3QjtBQUdBLG9CQUFJLE9BQU8sS0FBSyxLQUFLLEdBQUcsQ0FBQyxDQUFDO0FBQzFCLG9CQUFJLFlBQWEsS0FBSyxRQUFRLE1BQU0sT0FBTyxFQUFFLENBQUMsSUFBSSxLQUFLLFFBQVEsTUFBTSxPQUFPLEVBQUUsQ0FBQyxLQUFLLE1BQVE7QUFDNUYsb0JBQUksVUFBVyxXQUFXLE1BQVEsS0FBSyxJQUFJLE1BQU0sS0FBSztBQUd0RCxvQkFBSSxLQUFLLFdBQVcsR0FBRyxDQUFDLENBQUMsS0FBSyxDQUFDLE1BQU0sU0FBUztBQUM1Qyx1QkFBSyxZQUFZLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLHVCQUFLLFdBQVcsR0FBRyxDQUFDLENBQUMsSUFBSSxXQUFXLEtBQUssT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHLE9BQU87QUFBQSxnQkFDNUU7QUFFQSxxQkFBSyxNQUFNLFFBQVEsTUFBTSxHQUFHO0FBQUEsY0FDOUI7QUFBQSxZQUNGO0FBQUEsVUFDRixPQUFPO0FBQ0wsb0JBQVEsS0FBSyxXQUFXLEVBQUU7QUFDMUIsbUJBQU8sUUFBUSxNQUFNLFFBQVEsS0FBSztBQUFBLFVBQ3BDO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBVUEsTUFBTSxXQUFXO0FBQ2YsY0FBSSxPQUFPO0FBQ1gsY0FBSSxPQUFPO0FBQ1gsY0FBSSxNQUFNO0FBR1YsY0FBSSxLQUFLLFdBQVcsR0FBRztBQUVyQixnQkFBSSxLQUFLLFFBQVEsUUFBUTtBQUN2QixtQkFBSyxLQUFLLFFBQVEsQ0FBQyxFQUFFO0FBQUEsWUFDdkI7QUFBQSxVQUNGLFdBQVcsS0FBSyxXQUFXLEdBQUc7QUFFNUIsZ0JBQUksTUFBTSxLQUFLLGFBQWE7QUFDNUIsZ0JBQUksUUFBUSxJQUFJLFFBQVEsS0FBSyxDQUFDLENBQUM7QUFDL0IsZ0JBQUksU0FBUyxHQUFHO0FBQ2QsbUJBQUssU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFO0FBQUEsWUFDM0IsV0FBVyxLQUFLLFFBQVEsUUFBUTtBQUM5QixtQkFBSyxLQUFLLFFBQVEsQ0FBQyxFQUFFO0FBQ3JCLHFCQUFPLFdBQVcsS0FBSyxDQUFDLENBQUM7QUFBQSxZQUMzQjtBQUFBLFVBQ0YsV0FBVyxLQUFLLFdBQVcsR0FBRztBQUM1QixtQkFBTyxXQUFXLEtBQUssQ0FBQyxDQUFDO0FBQ3pCLGlCQUFLLFNBQVMsS0FBSyxDQUFDLEdBQUcsRUFBRTtBQUFBLFVBQzNCO0FBR0EsY0FBSSxPQUFPLE9BQU8sYUFBYTtBQUM3QixtQkFBTztBQUFBLFVBQ1Q7QUFHQSxjQUFJLE9BQU8sU0FBUyxhQUFhLEtBQUssV0FBVyxZQUFZLEtBQUssWUFBWTtBQUM1RSxpQkFBSyxPQUFPLEtBQUs7QUFBQSxjQUNmLE9BQU87QUFBQSxjQUNQLFFBQVEsV0FBVztBQUNqQixxQkFBSyxLQUFLLE1BQU0sTUFBTSxJQUFJO0FBQUEsY0FDNUI7QUFBQSxZQUNGLENBQUM7QUFFRCxtQkFBTztBQUFBLFVBQ1Q7QUFHQSxjQUFJLFFBQVEsS0FBSyxXQUFXLEVBQUU7QUFFOUIsY0FBSSxPQUFPO0FBQ1QsZ0JBQUksT0FBTyxTQUFTLFlBQVksUUFBUSxHQUFHO0FBRXpDLGtCQUFJLFVBQVUsS0FBSyxRQUFRLEVBQUU7QUFDN0Isa0JBQUksU0FBUztBQUNYLHFCQUFLLE1BQU0sSUFBSSxJQUFJO0FBQUEsY0FDckI7QUFHQSxvQkFBTSxRQUFRO0FBQ2Qsb0JBQU0sU0FBUztBQUNmLG1CQUFLLFlBQVksRUFBRTtBQUduQixrQkFBSSxDQUFDLEtBQUssYUFBYSxNQUFNLFNBQVMsQ0FBQyxNQUFNLE1BQU0sTUFBTSxRQUFRLEdBQUc7QUFDbEUsc0JBQU0sTUFBTSxjQUFjO0FBQUEsY0FDNUI7QUFHQSxrQkFBSSxjQUFjLFdBQVc7QUFFM0Isb0JBQUksU0FBUztBQUNYLHVCQUFLLEtBQUssSUFBSSxJQUFJO0FBQUEsZ0JBQ3BCO0FBRUEscUJBQUssTUFBTSxRQUFRLEVBQUU7QUFBQSxjQUN2QjtBQUdBLGtCQUFJLFdBQVcsQ0FBQyxLQUFLLFdBQVc7QUFDOUIsb0JBQUksV0FBVyxXQUFXO0FBQ3hCLHNCQUFJLENBQUMsS0FBSyxXQUFXO0FBQ25CLGdDQUFZO0FBQUEsa0JBQ2QsT0FBTztBQUNMLCtCQUFXLFVBQVUsQ0FBQztBQUFBLGtCQUN4QjtBQUFBLGdCQUNGO0FBQ0EsMkJBQVcsVUFBVSxDQUFDO0FBQUEsY0FDeEIsT0FBTztBQUNMLDRCQUFZO0FBQUEsY0FDZDtBQUFBLFlBQ0YsT0FBTztBQUNMLGtCQUFJLEtBQUssV0FBVztBQUNsQixvQkFBSSxXQUFXLEtBQUssUUFBUSxFQUFFLElBQUlBLFFBQU8sSUFBSSxjQUFjLE1BQU0sYUFBYTtBQUM5RSxvQkFBSSxXQUFXLE1BQU0sWUFBWSxNQUFNLFlBQVksTUFBTSxRQUFRO0FBQ2pFLHVCQUFPLE1BQU0sU0FBUyxXQUFXLFdBQVcsS0FBSyxJQUFJLE1BQU0sS0FBSztBQUFBLGNBQ2xFLE9BQU87QUFDTCx1QkFBTyxNQUFNLE1BQU07QUFBQSxjQUNyQjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBT0EsU0FBUyxTQUFTLElBQUk7QUFDcEIsY0FBSSxPQUFPO0FBR1gsY0FBSSxPQUFPLE9BQU8sVUFBVTtBQUMxQixnQkFBSSxRQUFRLEtBQUssV0FBVyxFQUFFO0FBQzlCLG1CQUFPLFFBQVEsQ0FBQyxNQUFNLFVBQVU7QUFBQSxVQUNsQztBQUdBLG1CQUFTLElBQUUsR0FBRyxJQUFFLEtBQUssUUFBUSxRQUFRLEtBQUs7QUFDeEMsZ0JBQUksQ0FBQyxLQUFLLFFBQVEsQ0FBQyxFQUFFLFNBQVM7QUFDNUIscUJBQU87QUFBQSxZQUNUO0FBQUEsVUFDRjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLFVBQVUsU0FBUyxJQUFJO0FBQ3JCLGNBQUksT0FBTztBQUNYLGNBQUksV0FBVyxLQUFLO0FBR3BCLGNBQUksUUFBUSxLQUFLLFdBQVcsRUFBRTtBQUM5QixjQUFJLE9BQU87QUFDVCx1QkFBVyxLQUFLLFFBQVEsTUFBTSxPQUFPLEVBQUUsQ0FBQyxJQUFJO0FBQUEsVUFDOUM7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTUEsT0FBTyxXQUFXO0FBQ2hCLGlCQUFPLEtBQUs7QUFBQSxRQUNkO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLFFBQVEsV0FBVztBQUNqQixjQUFJLE9BQU87QUFHWCxjQUFJLFNBQVMsS0FBSztBQUNsQixtQkFBUyxJQUFFLEdBQUcsSUFBRSxPQUFPLFFBQVEsS0FBSztBQUVsQyxnQkFBSSxDQUFDLE9BQU8sQ0FBQyxFQUFFLFNBQVM7QUFDdEIsbUJBQUssS0FBSyxPQUFPLENBQUMsRUFBRSxHQUFHO0FBQUEsWUFDekI7QUFHQSxnQkFBSSxDQUFDLEtBQUssV0FBVztBQUVuQixtQkFBSyxZQUFZLE9BQU8sQ0FBQyxFQUFFLEtBQUs7QUFHaEMscUJBQU8sQ0FBQyxFQUFFLE1BQU0sb0JBQW9CLFNBQVMsT0FBTyxDQUFDLEVBQUUsVUFBVSxLQUFLO0FBQ3RFLHFCQUFPLENBQUMsRUFBRSxNQUFNLG9CQUFvQkEsUUFBTyxlQUFlLE9BQU8sQ0FBQyxFQUFFLFNBQVMsS0FBSztBQUNsRixxQkFBTyxDQUFDLEVBQUUsTUFBTSxvQkFBb0IsU0FBUyxPQUFPLENBQUMsRUFBRSxRQUFRLEtBQUs7QUFHcEUsY0FBQUEsUUFBTyxtQkFBbUIsT0FBTyxDQUFDLEVBQUUsS0FBSztBQUFBLFlBQzNDO0FBR0EsbUJBQU8sT0FBTyxDQUFDLEVBQUU7QUFHakIsaUJBQUssWUFBWSxPQUFPLENBQUMsRUFBRSxHQUFHO0FBQUEsVUFDaEM7QUFHQSxjQUFJLFFBQVFBLFFBQU8sT0FBTyxRQUFRLElBQUk7QUFDdEMsY0FBSSxTQUFTLEdBQUc7QUFDZCxZQUFBQSxRQUFPLE9BQU8sT0FBTyxPQUFPLENBQUM7QUFBQSxVQUMvQjtBQUdBLGNBQUksV0FBVztBQUNmLGVBQUssSUFBRSxHQUFHLElBQUVBLFFBQU8sT0FBTyxRQUFRLEtBQUs7QUFDckMsZ0JBQUlBLFFBQU8sT0FBTyxDQUFDLEVBQUUsU0FBUyxLQUFLLFFBQVEsS0FBSyxLQUFLLFFBQVFBLFFBQU8sT0FBTyxDQUFDLEVBQUUsSUFBSSxLQUFLLEdBQUc7QUFDeEYseUJBQVc7QUFDWDtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBRUEsY0FBSSxTQUFTLFVBQVU7QUFDckIsbUJBQU8sTUFBTSxLQUFLLElBQUk7QUFBQSxVQUN4QjtBQUdBLFVBQUFBLFFBQU8sVUFBVTtBQUdqQixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVUsQ0FBQztBQUNoQixpQkFBTztBQUVQLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVVBLElBQUksU0FBUyxPQUFPLElBQUksSUFBSSxNQUFNO0FBQ2hDLGNBQUksT0FBTztBQUNYLGNBQUksU0FBUyxLQUFLLFFBQVEsS0FBSztBQUUvQixjQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLG1CQUFPLEtBQUssT0FBTyxFQUFDLElBQVEsSUFBUSxLQUFVLElBQUksRUFBQyxJQUFRLEdBQU0sQ0FBQztBQUFBLFVBQ3BFO0FBRUEsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVNBLEtBQUssU0FBUyxPQUFPLElBQUksSUFBSTtBQUMzQixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSyxRQUFRLEtBQUs7QUFDL0IsY0FBSSxJQUFJO0FBR1IsY0FBSSxPQUFPLE9BQU8sVUFBVTtBQUMxQixpQkFBSztBQUNMLGlCQUFLO0FBQUEsVUFDUDtBQUVBLGNBQUksTUFBTSxJQUFJO0FBRVosaUJBQUssSUFBRSxHQUFHLElBQUUsT0FBTyxRQUFRLEtBQUs7QUFDOUIsa0JBQUksT0FBUSxPQUFPLE9BQU8sQ0FBQyxFQUFFO0FBQzdCLGtCQUFJLE9BQU8sT0FBTyxDQUFDLEVBQUUsTUFBTSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQzlDLHVCQUFPLE9BQU8sR0FBRyxDQUFDO0FBQ2xCO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGLFdBQVcsT0FBTztBQUVoQixpQkFBSyxRQUFRLEtBQUssSUFBSSxDQUFDO0FBQUEsVUFDekIsT0FBTztBQUVMLGdCQUFJLE9BQU8sT0FBTyxLQUFLLElBQUk7QUFDM0IsaUJBQUssSUFBRSxHQUFHLElBQUUsS0FBSyxRQUFRLEtBQUs7QUFDNUIsa0JBQUssS0FBSyxDQUFDLEVBQUUsUUFBUSxLQUFLLE1BQU0sS0FBTSxNQUFNLFFBQVEsS0FBSyxLQUFLLENBQUMsQ0FBQyxDQUFDLEdBQUc7QUFDbEUscUJBQUssS0FBSyxDQUFDLENBQUMsSUFBSSxDQUFDO0FBQUEsY0FDbkI7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFTQSxNQUFNLFNBQVMsT0FBTyxJQUFJLElBQUk7QUFDNUIsY0FBSSxPQUFPO0FBR1gsZUFBSyxHQUFHLE9BQU8sSUFBSSxJQUFJLENBQUM7QUFFeEIsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVNBLE9BQU8sU0FBUyxPQUFPLElBQUksS0FBSztBQUM5QixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSyxRQUFRLEtBQUs7QUFHL0IsbUJBQVMsSUFBRSxPQUFPLFNBQU8sR0FBRyxLQUFHLEdBQUcsS0FBSztBQUVyQyxnQkFBSSxDQUFDLE9BQU8sQ0FBQyxFQUFFLE1BQU0sT0FBTyxDQUFDLEVBQUUsT0FBTyxNQUFNLFVBQVUsUUFBUTtBQUM1RCx5QkFBVyxTQUFTLElBQUk7QUFDdEIsbUJBQUcsS0FBSyxNQUFNLElBQUksR0FBRztBQUFBLGNBQ3ZCLEVBQUUsS0FBSyxNQUFNLE9BQU8sQ0FBQyxFQUFFLEVBQUUsR0FBRyxDQUFDO0FBRzdCLGtCQUFJLE9BQU8sQ0FBQyxFQUFFLE1BQU07QUFDbEIscUJBQUssSUFBSSxPQUFPLE9BQU8sQ0FBQyxFQUFFLElBQUksT0FBTyxDQUFDLEVBQUUsRUFBRTtBQUFBLGNBQzVDO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFHQSxlQUFLLFdBQVcsS0FBSztBQUVyQixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQVFBLFlBQVksU0FBUyxPQUFPO0FBQzFCLGNBQUksT0FBTztBQUVYLGNBQUksS0FBSyxPQUFPLFNBQVMsR0FBRztBQUMxQixnQkFBSSxPQUFPLEtBQUssT0FBTyxDQUFDO0FBR3hCLGdCQUFJLEtBQUssVUFBVSxPQUFPO0FBQ3hCLG1CQUFLLE9BQU8sTUFBTTtBQUNsQixtQkFBSyxXQUFXO0FBQUEsWUFDbEI7QUFHQSxnQkFBSSxDQUFDLE9BQU87QUFDVixtQkFBSyxPQUFPO0FBQUEsWUFDZDtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFPQSxRQUFRLFNBQVMsT0FBTztBQUN0QixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsTUFBTTtBQUtuQixjQUFJLENBQUMsS0FBSyxhQUFhLE1BQU0sU0FBUyxDQUFDLE1BQU0sTUFBTSxVQUFVLENBQUMsTUFBTSxNQUFNLFNBQVMsTUFBTSxNQUFNLGNBQWMsTUFBTSxPQUFPO0FBQ3hILHVCQUFXLEtBQUssT0FBTyxLQUFLLE1BQU0sS0FBSyxHQUFHLEdBQUc7QUFDN0MsbUJBQU87QUFBQSxVQUNUO0FBR0EsY0FBSSxPQUFPLENBQUMsRUFBRSxNQUFNLFNBQVMsS0FBSyxRQUFRLE1BQU0sRUFBRSxDQUFDO0FBR25ELGVBQUssTUFBTSxPQUFPLE1BQU0sR0FBRztBQUczQixjQUFJLENBQUMsS0FBSyxhQUFhLE1BQU07QUFDM0IsaUJBQUssS0FBSyxNQUFNLEtBQUssSUFBSSxFQUFFLEtBQUssTUFBTSxHQUFHO0FBQUEsVUFDM0M7QUFHQSxjQUFJLEtBQUssYUFBYSxNQUFNO0FBQzFCLGlCQUFLLE1BQU0sUUFBUSxNQUFNLEdBQUc7QUFDNUIsa0JBQU0sUUFBUSxNQUFNLFVBQVU7QUFDOUIsa0JBQU0sWUFBWTtBQUNsQixrQkFBTSxhQUFhQSxRQUFPLElBQUk7QUFFOUIsZ0JBQUksV0FBWSxNQUFNLFFBQVEsTUFBTSxVQUFVLE1BQVEsS0FBSyxJQUFJLE1BQU0sS0FBSztBQUMxRSxpQkFBSyxXQUFXLE1BQU0sR0FBRyxJQUFJLFdBQVcsS0FBSyxPQUFPLEtBQUssTUFBTSxLQUFLLEdBQUcsT0FBTztBQUFBLFVBQ2hGO0FBR0EsY0FBSSxLQUFLLGFBQWEsQ0FBQyxNQUFNO0FBQzNCLGtCQUFNLFVBQVU7QUFDaEIsa0JBQU0sU0FBUztBQUNmLGtCQUFNLFFBQVEsTUFBTSxVQUFVO0FBQzlCLGtCQUFNLFlBQVk7QUFDbEIsaUJBQUssWUFBWSxNQUFNLEdBQUc7QUFHMUIsaUJBQUssYUFBYSxNQUFNLEtBQUs7QUFHN0IsWUFBQUEsUUFBTyxhQUFhO0FBQUEsVUFDdEI7QUFHQSxjQUFJLENBQUMsS0FBSyxhQUFhLENBQUMsTUFBTTtBQUM1QixpQkFBSyxLQUFLLE1BQU0sS0FBSyxJQUFJO0FBQUEsVUFDM0I7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFPQSxhQUFhLFNBQVMsSUFBSTtBQUN4QixjQUFJLE9BQU87QUFFWCxjQUFJLEtBQUssV0FBVyxFQUFFLEdBQUc7QUFFdkIsZ0JBQUksT0FBTyxLQUFLLFdBQVcsRUFBRSxNQUFNLFlBQVk7QUFDN0MsMkJBQWEsS0FBSyxXQUFXLEVBQUUsQ0FBQztBQUFBLFlBQ2xDLE9BQU87QUFDTCxrQkFBSSxRQUFRLEtBQUssV0FBVyxFQUFFO0FBQzlCLGtCQUFJLFNBQVMsTUFBTSxPQUFPO0FBQ3hCLHNCQUFNLE1BQU0sb0JBQW9CLFNBQVMsS0FBSyxXQUFXLEVBQUUsR0FBRyxLQUFLO0FBQUEsY0FDckU7QUFBQSxZQUNGO0FBRUEsbUJBQU8sS0FBSyxXQUFXLEVBQUU7QUFBQSxVQUMzQjtBQUVBLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLFlBQVksU0FBUyxJQUFJO0FBQ3ZCLGNBQUksT0FBTztBQUdYLG1CQUFTLElBQUUsR0FBRyxJQUFFLEtBQUssUUFBUSxRQUFRLEtBQUs7QUFDeEMsZ0JBQUksT0FBTyxLQUFLLFFBQVEsQ0FBQyxFQUFFLEtBQUs7QUFDOUIscUJBQU8sS0FBSyxRQUFRLENBQUM7QUFBQSxZQUN2QjtBQUFBLFVBQ0Y7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTUEsZ0JBQWdCLFdBQVc7QUFDekIsY0FBSSxPQUFPO0FBRVgsZUFBSyxPQUFPO0FBR1osbUJBQVMsSUFBRSxHQUFHLElBQUUsS0FBSyxRQUFRLFFBQVEsS0FBSztBQUN4QyxnQkFBSSxLQUFLLFFBQVEsQ0FBQyxFQUFFLFFBQVE7QUFDMUIscUJBQU8sS0FBSyxRQUFRLENBQUMsRUFBRSxNQUFNO0FBQUEsWUFDL0I7QUFBQSxVQUNGO0FBR0EsaUJBQU8sSUFBSUksT0FBTSxJQUFJO0FBQUEsUUFDdkI7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUtBLFFBQVEsV0FBVztBQUNqQixjQUFJLE9BQU87QUFDWCxjQUFJLFFBQVEsS0FBSztBQUNqQixjQUFJLE1BQU07QUFDVixjQUFJLElBQUk7QUFHUixjQUFJLEtBQUssUUFBUSxTQUFTLE9BQU87QUFDL0I7QUFBQSxVQUNGO0FBR0EsZUFBSyxJQUFFLEdBQUcsSUFBRSxLQUFLLFFBQVEsUUFBUSxLQUFLO0FBQ3BDLGdCQUFJLEtBQUssUUFBUSxDQUFDLEVBQUUsUUFBUTtBQUMxQjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBR0EsZUFBSyxJQUFFLEtBQUssUUFBUSxTQUFTLEdBQUcsS0FBRyxHQUFHLEtBQUs7QUFDekMsZ0JBQUksT0FBTyxPQUFPO0FBQ2hCO0FBQUEsWUFDRjtBQUVBLGdCQUFJLEtBQUssUUFBUSxDQUFDLEVBQUUsUUFBUTtBQUUxQixrQkFBSSxLQUFLLGFBQWEsS0FBSyxRQUFRLENBQUMsRUFBRSxPQUFPO0FBQzNDLHFCQUFLLFFBQVEsQ0FBQyxFQUFFLE1BQU0sV0FBVyxDQUFDO0FBQUEsY0FDcEM7QUFHQSxtQkFBSyxRQUFRLE9BQU8sR0FBRyxDQUFDO0FBQ3hCO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBT0EsY0FBYyxTQUFTLElBQUk7QUFDekIsY0FBSSxPQUFPO0FBRVgsY0FBSSxPQUFPLE9BQU8sYUFBYTtBQUM3QixnQkFBSSxNQUFNLENBQUM7QUFDWCxxQkFBUyxJQUFFLEdBQUcsSUFBRSxLQUFLLFFBQVEsUUFBUSxLQUFLO0FBQ3hDLGtCQUFJLEtBQUssS0FBSyxRQUFRLENBQUMsRUFBRSxHQUFHO0FBQUEsWUFDOUI7QUFFQSxtQkFBTztBQUFBLFVBQ1QsT0FBTztBQUNMLG1CQUFPLENBQUMsRUFBRTtBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBT0EsZ0JBQWdCLFNBQVMsT0FBTztBQUM5QixjQUFJLE9BQU87QUFHWCxnQkFBTSxNQUFNLGVBQWVKLFFBQU8sSUFBSSxtQkFBbUI7QUFDekQsZ0JBQU0sTUFBTSxhQUFhLFNBQVMsTUFBTSxLQUFLLElBQUk7QUFHakQsY0FBSSxNQUFNLFNBQVM7QUFDakIsa0JBQU0sTUFBTSxhQUFhLFFBQVEsTUFBTSxPQUFPO0FBQUEsVUFDaEQsT0FBTztBQUNMLGtCQUFNLE1BQU0sYUFBYSxRQUFRLE1BQU0sS0FBSztBQUFBLFVBQzlDO0FBR0EsZ0JBQU0sTUFBTSxhQUFhLE9BQU8sTUFBTTtBQUN0QyxjQUFJLE1BQU0sT0FBTztBQUNmLGtCQUFNLE1BQU0sYUFBYSxZQUFZLE1BQU0sVUFBVTtBQUNyRCxrQkFBTSxNQUFNLGFBQWEsVUFBVSxNQUFNLFNBQVM7QUFBQSxVQUNwRDtBQUNBLGdCQUFNLE1BQU0sYUFBYSxhQUFhLGVBQWUsTUFBTSxPQUFPQSxRQUFPLElBQUksV0FBVztBQUV4RixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFPQSxjQUFjLFNBQVMsTUFBTTtBQUMzQixjQUFJLE9BQU87QUFDWCxjQUFJLFFBQVFBLFFBQU8sY0FBY0EsUUFBTyxXQUFXLE9BQU8sUUFBUSxPQUFPLEtBQUs7QUFFOUUsY0FBSSxDQUFDLEtBQUssY0FBYztBQUN0QixtQkFBTztBQUFBLFVBQ1Q7QUFFQSxjQUFJQSxRQUFPLGtCQUFrQixLQUFLLGNBQWM7QUFDOUMsaUJBQUssYUFBYSxVQUFVO0FBQzVCLGlCQUFLLGFBQWEsV0FBVyxDQUFDO0FBQzlCLGdCQUFJLE9BQU87QUFDVCxrQkFBSTtBQUFFLHFCQUFLLGFBQWEsU0FBU0EsUUFBTztBQUFBLGNBQWdCLFNBQVEsR0FBRztBQUFBLGNBQUM7QUFBQSxZQUN0RTtBQUFBLFVBQ0Y7QUFDQSxlQUFLLGVBQWU7QUFFcEIsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU1BLGFBQWEsU0FBUyxNQUFNO0FBQzFCLGNBQUksVUFBVSxrQkFBa0IsS0FBS0EsUUFBTyxjQUFjQSxRQUFPLFdBQVcsU0FBUztBQUNyRixjQUFJLENBQUMsU0FBUztBQUNaLGlCQUFLLE1BQU07QUFBQSxVQUNiO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFTQSxVQUFJSSxTQUFRLFNBQVMsTUFBTTtBQUN6QixhQUFLLFVBQVU7QUFDZixhQUFLLEtBQUs7QUFBQSxNQUNaO0FBQ0EsTUFBQUEsT0FBTSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUtoQixNQUFNLFdBQVc7QUFDZixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSztBQUdsQixlQUFLLFNBQVMsT0FBTztBQUNyQixlQUFLLFFBQVEsT0FBTztBQUNwQixlQUFLLFVBQVUsT0FBTztBQUN0QixlQUFLLFFBQVEsT0FBTztBQUNwQixlQUFLLFFBQVE7QUFDYixlQUFLLFVBQVU7QUFDZixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFHZixlQUFLLE1BQU0sRUFBRUosUUFBTztBQUdwQixpQkFBTyxRQUFRLEtBQUssSUFBSTtBQUd4QixlQUFLLE9BQU87QUFFWixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTUEsUUFBUSxXQUFXO0FBQ2pCLGNBQUksT0FBTztBQUNYLGNBQUksU0FBUyxLQUFLO0FBQ2xCLGNBQUksU0FBVUEsUUFBTyxVQUFVLEtBQUssVUFBVSxLQUFLLFFBQVEsU0FBVSxJQUFJLEtBQUs7QUFFOUUsY0FBSSxPQUFPLFdBQVc7QUFFcEIsaUJBQUssUUFBUyxPQUFPQSxRQUFPLElBQUksZUFBZSxjQUFlQSxRQUFPLElBQUksZUFBZSxJQUFJQSxRQUFPLElBQUksV0FBVztBQUNsSCxpQkFBSyxNQUFNLEtBQUssZUFBZSxRQUFRQSxRQUFPLElBQUksV0FBVztBQUM3RCxpQkFBSyxNQUFNLFNBQVM7QUFDcEIsaUJBQUssTUFBTSxRQUFRQSxRQUFPLFVBQVU7QUFBQSxVQUN0QyxXQUFXLENBQUNBLFFBQU8sU0FBUztBQUUxQixpQkFBSyxRQUFRQSxRQUFPLGtCQUFrQjtBQUd0QyxpQkFBSyxXQUFXLEtBQUssZUFBZSxLQUFLLElBQUk7QUFDN0MsaUJBQUssTUFBTSxpQkFBaUIsU0FBUyxLQUFLLFVBQVUsS0FBSztBQUd6RCxpQkFBSyxVQUFVLEtBQUssY0FBYyxLQUFLLElBQUk7QUFDM0MsaUJBQUssTUFBTSxpQkFBaUJBLFFBQU8sZUFBZSxLQUFLLFNBQVMsS0FBSztBQUlyRSxpQkFBSyxTQUFTLEtBQUssYUFBYSxLQUFLLElBQUk7QUFDekMsaUJBQUssTUFBTSxpQkFBaUIsU0FBUyxLQUFLLFFBQVEsS0FBSztBQUd2RCxpQkFBSyxNQUFNLE1BQU0sT0FBTztBQUN4QixpQkFBSyxNQUFNLFVBQVUsT0FBTyxhQUFhLE9BQU8sU0FBUyxPQUFPO0FBQ2hFLGlCQUFLLE1BQU0sU0FBUyxTQUFTQSxRQUFPLE9BQU87QUFHM0MsaUJBQUssTUFBTSxLQUFLO0FBQUEsVUFDbEI7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBTUEsT0FBTyxXQUFXO0FBQ2hCLGNBQUksT0FBTztBQUNYLGNBQUksU0FBUyxLQUFLO0FBR2xCLGVBQUssU0FBUyxPQUFPO0FBQ3JCLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGVBQUssVUFBVSxPQUFPO0FBQ3RCLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGVBQUssUUFBUTtBQUNiLGVBQUssWUFBWTtBQUNqQixlQUFLLFVBQVU7QUFDZixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFHZixlQUFLLE1BQU0sRUFBRUEsUUFBTztBQUVwQixpQkFBTztBQUFBLFFBQ1Q7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUtBLGdCQUFnQixXQUFXO0FBQ3pCLGNBQUksT0FBTztBQUdYLGVBQUssUUFBUSxNQUFNLGFBQWEsS0FBSyxLQUFLLEtBQUssTUFBTSxRQUFRLEtBQUssTUFBTSxNQUFNLE9BQU8sQ0FBQztBQUd0RixlQUFLLE1BQU0sb0JBQW9CLFNBQVMsS0FBSyxVQUFVLEtBQUs7QUFBQSxRQUM5RDtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBS0EsZUFBZSxXQUFXO0FBQ3hCLGNBQUksT0FBTztBQUNYLGNBQUksU0FBUyxLQUFLO0FBR2xCLGlCQUFPLFlBQVksS0FBSyxLQUFLLEtBQUssTUFBTSxXQUFXLEVBQUUsSUFBSTtBQUd6RCxjQUFJLE9BQU8sS0FBSyxPQUFPLE9BQU8sRUFBRSxXQUFXLEdBQUc7QUFDNUMsbUJBQU8sVUFBVSxFQUFDLFdBQVcsQ0FBQyxHQUFHLE9BQU8sWUFBWSxHQUFJLEVBQUM7QUFBQSxVQUMzRDtBQUVBLGNBQUksT0FBTyxXQUFXLFVBQVU7QUFDOUIsbUJBQU8sU0FBUztBQUNoQixtQkFBTyxNQUFNLE1BQU07QUFDbkIsbUJBQU8sV0FBVztBQUFBLFVBQ3BCO0FBR0EsZUFBSyxNQUFNLG9CQUFvQkEsUUFBTyxlQUFlLEtBQUssU0FBUyxLQUFLO0FBQUEsUUFDMUU7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUtBLGNBQWMsV0FBVztBQUN2QixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSztBQUdsQixjQUFJLE9BQU8sY0FBYyxVQUFVO0FBR2pDLG1CQUFPLFlBQVksS0FBSyxLQUFLLEtBQUssTUFBTSxXQUFXLEVBQUUsSUFBSTtBQUd6RCxnQkFBSSxPQUFPLFFBQVEsVUFBVSxDQUFDLE1BQU0sVUFBVTtBQUM1QyxxQkFBTyxRQUFRLFVBQVUsQ0FBQyxJQUFJLE9BQU8sWUFBWTtBQUFBLFlBQ25EO0FBR0EsbUJBQU8sT0FBTyxJQUFJO0FBQUEsVUFDcEI7QUFHQSxlQUFLLE1BQU0sb0JBQW9CLFNBQVMsS0FBSyxRQUFRLEtBQUs7QUFBQSxRQUM1RDtBQUFBLE1BQ0Y7QUFLQSxVQUFJLFFBQVEsQ0FBQztBQU1iLFVBQUksYUFBYSxTQUFTLE1BQU07QUFDOUIsWUFBSSxNQUFNLEtBQUs7QUFHZixZQUFJLE1BQU0sR0FBRyxHQUFHO0FBRWQsZUFBSyxZQUFZLE1BQU0sR0FBRyxFQUFFO0FBRzVCLG9CQUFVLElBQUk7QUFFZDtBQUFBLFFBQ0Y7QUFFQSxZQUFJLHNCQUFzQixLQUFLLEdBQUcsR0FBRztBQUVuQyxjQUFJLE9BQU8sS0FBSyxJQUFJLE1BQU0sR0FBRyxFQUFFLENBQUMsQ0FBQztBQUNqQyxjQUFJLFdBQVcsSUFBSSxXQUFXLEtBQUssTUFBTTtBQUN6QyxtQkFBUyxJQUFFLEdBQUcsSUFBRSxLQUFLLFFBQVEsRUFBRSxHQUFHO0FBQ2hDLHFCQUFTLENBQUMsSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUFBLFVBQ2pDO0FBRUEsMEJBQWdCLFNBQVMsUUFBUSxJQUFJO0FBQUEsUUFDdkMsT0FBTztBQUVMLGNBQUksTUFBTSxJQUFJLGVBQWU7QUFDN0IsY0FBSSxLQUFLLEtBQUssS0FBSyxRQUFRLEtBQUssSUFBSTtBQUNwQyxjQUFJLGtCQUFrQixLQUFLLEtBQUs7QUFDaEMsY0FBSSxlQUFlO0FBR25CLGNBQUksS0FBSyxLQUFLLFNBQVM7QUFDckIsbUJBQU8sS0FBSyxLQUFLLEtBQUssT0FBTyxFQUFFLFFBQVEsU0FBUyxLQUFLO0FBQ25ELGtCQUFJLGlCQUFpQixLQUFLLEtBQUssS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUFBLFlBQ2xELENBQUM7QUFBQSxVQUNIO0FBRUEsY0FBSSxTQUFTLFdBQVc7QUFFdEIsZ0JBQUksUUFBUSxJQUFJLFNBQVMsSUFBSSxDQUFDO0FBQzlCLGdCQUFJLFNBQVMsT0FBTyxTQUFTLE9BQU8sU0FBUyxLQUFLO0FBQ2hELG1CQUFLLE1BQU0sYUFBYSxNQUFNLDRDQUE0QyxJQUFJLFNBQVMsR0FBRztBQUMxRjtBQUFBLFlBQ0Y7QUFFQSw0QkFBZ0IsSUFBSSxVQUFVLElBQUk7QUFBQSxVQUNwQztBQUNBLGNBQUksVUFBVSxXQUFXO0FBRXZCLGdCQUFJLEtBQUssV0FBVztBQUNsQixtQkFBSyxTQUFTO0FBQ2QsbUJBQUssWUFBWTtBQUNqQixtQkFBSyxVQUFVLENBQUM7QUFDaEIscUJBQU8sTUFBTSxHQUFHO0FBQ2hCLG1CQUFLLEtBQUs7QUFBQSxZQUNaO0FBQUEsVUFDRjtBQUNBLHNCQUFZLEdBQUc7QUFBQSxRQUNqQjtBQUFBLE1BQ0Y7QUFNQSxVQUFJLGNBQWMsU0FBUyxLQUFLO0FBQzlCLFlBQUk7QUFDRixjQUFJLEtBQUs7QUFBQSxRQUNYLFNBQVMsR0FBRztBQUNWLGNBQUksUUFBUTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBT0EsVUFBSSxrQkFBa0IsU0FBUyxhQUFhLE1BQU07QUFFaEQsWUFBSSxRQUFRLFdBQVc7QUFDckIsZUFBSyxNQUFNLGFBQWEsTUFBTSw2QkFBNkI7QUFBQSxRQUM3RDtBQUdBLFlBQUksVUFBVSxTQUFTLFFBQVE7QUFDN0IsY0FBSSxVQUFVLEtBQUssUUFBUSxTQUFTLEdBQUc7QUFDckMsa0JBQU0sS0FBSyxJQUFJLElBQUk7QUFDbkIsc0JBQVUsTUFBTSxNQUFNO0FBQUEsVUFDeEIsT0FBTztBQUNMLGtCQUFNO0FBQUEsVUFDUjtBQUFBLFFBQ0Y7QUFHQSxZQUFJLE9BQU8sWUFBWSxlQUFlQSxRQUFPLElBQUksZ0JBQWdCLFdBQVcsR0FBRztBQUM3RSxVQUFBQSxRQUFPLElBQUksZ0JBQWdCLFdBQVcsRUFBRSxLQUFLLE9BQU8sRUFBRSxNQUFNLEtBQUs7QUFBQSxRQUNuRSxPQUFPO0FBQ0wsVUFBQUEsUUFBTyxJQUFJLGdCQUFnQixhQUFhLFNBQVMsS0FBSztBQUFBLFFBQ3hEO0FBQUEsTUFDRjtBQU9BLFVBQUksWUFBWSxTQUFTLE1BQU0sUUFBUTtBQUVyQyxZQUFJLFVBQVUsQ0FBQyxLQUFLLFdBQVc7QUFDN0IsZUFBSyxZQUFZLE9BQU87QUFBQSxRQUMxQjtBQUdBLFlBQUksT0FBTyxLQUFLLEtBQUssT0FBTyxFQUFFLFdBQVcsR0FBRztBQUMxQyxlQUFLLFVBQVUsRUFBQyxXQUFXLENBQUMsR0FBRyxLQUFLLFlBQVksR0FBSSxFQUFDO0FBQUEsUUFDdkQ7QUFHQSxZQUFJLEtBQUssV0FBVyxVQUFVO0FBQzVCLGVBQUssU0FBUztBQUNkLGVBQUssTUFBTSxNQUFNO0FBQ2pCLGVBQUssV0FBVztBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUtBLFVBQUksb0JBQW9CLFdBQVc7QUFFakMsWUFBSSxDQUFDQSxRQUFPLGVBQWU7QUFDekI7QUFBQSxRQUNGO0FBR0EsWUFBSTtBQUNGLGNBQUksT0FBTyxpQkFBaUIsYUFBYTtBQUN2QyxZQUFBQSxRQUFPLE1BQU0sSUFBSSxhQUFhO0FBQUEsVUFDaEMsV0FBVyxPQUFPLHVCQUF1QixhQUFhO0FBQ3BELFlBQUFBLFFBQU8sTUFBTSxJQUFJLG1CQUFtQjtBQUFBLFVBQ3RDLE9BQU87QUFDTCxZQUFBQSxRQUFPLGdCQUFnQjtBQUFBLFVBQ3pCO0FBQUEsUUFDRixTQUFRLEdBQUc7QUFDVCxVQUFBQSxRQUFPLGdCQUFnQjtBQUFBLFFBQ3pCO0FBR0EsWUFBSSxDQUFDQSxRQUFPLEtBQUs7QUFDZixVQUFBQSxRQUFPLGdCQUFnQjtBQUFBLFFBQ3pCO0FBSUEsWUFBSSxNQUFPLGlCQUFpQixLQUFLQSxRQUFPLGNBQWNBLFFBQU8sV0FBVyxRQUFRO0FBQ2hGLFlBQUksYUFBYUEsUUFBTyxjQUFjQSxRQUFPLFdBQVcsV0FBVyxNQUFNLHdCQUF3QjtBQUNqRyxZQUFJLFVBQVUsYUFBYSxTQUFTLFdBQVcsQ0FBQyxHQUFHLEVBQUUsSUFBSTtBQUN6RCxZQUFJLE9BQU8sV0FBVyxVQUFVLEdBQUc7QUFDakMsY0FBSSxTQUFTLFNBQVMsS0FBS0EsUUFBTyxjQUFjQSxRQUFPLFdBQVcsVUFBVSxZQUFZLENBQUM7QUFDekYsY0FBSUEsUUFBTyxjQUFjLENBQUMsUUFBUTtBQUNoQyxZQUFBQSxRQUFPLGdCQUFnQjtBQUFBLFVBQ3pCO0FBQUEsUUFDRjtBQUdBLFlBQUlBLFFBQU8sZUFBZTtBQUN4QixVQUFBQSxRQUFPLGFBQWMsT0FBT0EsUUFBTyxJQUFJLGVBQWUsY0FBZUEsUUFBTyxJQUFJLGVBQWUsSUFBSUEsUUFBTyxJQUFJLFdBQVc7QUFDekgsVUFBQUEsUUFBTyxXQUFXLEtBQUssZUFBZUEsUUFBTyxTQUFTLElBQUlBLFFBQU8sU0FBU0EsUUFBTyxJQUFJLFdBQVc7QUFDaEcsVUFBQUEsUUFBTyxXQUFXLFFBQVFBLFFBQU8sSUFBSSxXQUFXO0FBQUEsUUFDbEQ7QUFHQSxRQUFBQSxRQUFPLE9BQU87QUFBQSxNQUNoQjtBQUdBLFVBQUksT0FBTyxXQUFXLGNBQWMsT0FBTyxLQUFLO0FBQzlDLGVBQU8sQ0FBQyxHQUFHLFdBQVc7QUFDcEIsaUJBQU87QUFBQSxZQUNMLFFBQVFBO0FBQUEsWUFDUixNQUFNRztBQUFBLFVBQ1I7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBR0EsVUFBSSxPQUFPLFlBQVksYUFBYTtBQUNsQyxnQkFBUSxTQUFTSDtBQUNqQixnQkFBUSxPQUFPRztBQUFBLE1BQ2pCO0FBR0EsVUFBSSxPQUFPLFdBQVcsYUFBYTtBQUNqQyxlQUFPLGVBQWVKO0FBQ3RCLGVBQU8sU0FBU0M7QUFDaEIsZUFBTyxPQUFPRztBQUNkLGVBQU8sUUFBUUM7QUFBQSxNQUNqQixXQUFXLE9BQU8sV0FBVyxhQUFhO0FBQ3hDLGVBQU8sZUFBZUw7QUFDdEIsZUFBTyxTQUFTQztBQUNoQixlQUFPLE9BQU9HO0FBQ2QsZUFBTyxRQUFRQztBQUFBLE1BQ2pCO0FBQUEsSUFDRixHQUFHO0FBZUgsS0FBQyxXQUFXO0FBRVY7QUFHQSxtQkFBYSxVQUFVLE9BQU8sQ0FBQyxHQUFHLEdBQUcsQ0FBQztBQUN0QyxtQkFBYSxVQUFVLGVBQWUsQ0FBQyxHQUFHLEdBQUcsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQVd4RCxtQkFBYSxVQUFVLFNBQVMsU0FBUyxLQUFLO0FBQzVDLFlBQUksT0FBTztBQUdYLFlBQUksQ0FBQyxLQUFLLE9BQU8sQ0FBQyxLQUFLLElBQUksVUFBVTtBQUNuQyxpQkFBTztBQUFBLFFBQ1Q7QUFHQSxpQkFBUyxJQUFFLEtBQUssT0FBTyxTQUFPLEdBQUcsS0FBRyxHQUFHLEtBQUs7QUFDMUMsZUFBSyxPQUFPLENBQUMsRUFBRSxPQUFPLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBVUEsbUJBQWEsVUFBVSxNQUFNLFNBQVMsR0FBRyxHQUFHLEdBQUc7QUFDN0MsWUFBSSxPQUFPO0FBR1gsWUFBSSxDQUFDLEtBQUssT0FBTyxDQUFDLEtBQUssSUFBSSxVQUFVO0FBQ25DLGlCQUFPO0FBQUEsUUFDVDtBQUdBLFlBQUssT0FBTyxNQUFNLFdBQVksS0FBSyxLQUFLLENBQUMsSUFBSTtBQUM3QyxZQUFLLE9BQU8sTUFBTSxXQUFZLEtBQUssS0FBSyxDQUFDLElBQUk7QUFFN0MsWUFBSSxPQUFPLE1BQU0sVUFBVTtBQUN6QixlQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsQ0FBQztBQUVwQixjQUFJLE9BQU8sS0FBSyxJQUFJLFNBQVMsY0FBYyxhQUFhO0FBQ3RELGlCQUFLLElBQUksU0FBUyxVQUFVLGdCQUFnQixLQUFLLEtBQUssQ0FBQyxHQUFHLE9BQU8sSUFBSSxhQUFhLEdBQUc7QUFDckYsaUJBQUssSUFBSSxTQUFTLFVBQVUsZ0JBQWdCLEtBQUssS0FBSyxDQUFDLEdBQUcsT0FBTyxJQUFJLGFBQWEsR0FBRztBQUNyRixpQkFBSyxJQUFJLFNBQVMsVUFBVSxnQkFBZ0IsS0FBSyxLQUFLLENBQUMsR0FBRyxPQUFPLElBQUksYUFBYSxHQUFHO0FBQUEsVUFDdkYsT0FBTztBQUNMLGlCQUFLLElBQUksU0FBUyxZQUFZLEtBQUssS0FBSyxDQUFDLEdBQUcsS0FBSyxLQUFLLENBQUMsR0FBRyxLQUFLLEtBQUssQ0FBQyxDQUFDO0FBQUEsVUFDeEU7QUFBQSxRQUNGLE9BQU87QUFDTCxpQkFBTyxLQUFLO0FBQUEsUUFDZDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBZ0JBLG1CQUFhLFVBQVUsY0FBYyxTQUFTLEdBQUcsR0FBRyxHQUFHLEtBQUssS0FBSyxLQUFLO0FBQ3BFLFlBQUksT0FBTztBQUdYLFlBQUksQ0FBQyxLQUFLLE9BQU8sQ0FBQyxLQUFLLElBQUksVUFBVTtBQUNuQyxpQkFBTztBQUFBLFFBQ1Q7QUFHQSxZQUFJLEtBQUssS0FBSztBQUNkLFlBQUssT0FBTyxNQUFNLFdBQVksR0FBRyxDQUFDLElBQUk7QUFDdEMsWUFBSyxPQUFPLE1BQU0sV0FBWSxHQUFHLENBQUMsSUFBSTtBQUN0QyxjQUFPLE9BQU8sUUFBUSxXQUFZLEdBQUcsQ0FBQyxJQUFJO0FBQzFDLGNBQU8sT0FBTyxRQUFRLFdBQVksR0FBRyxDQUFDLElBQUk7QUFDMUMsY0FBTyxPQUFPLFFBQVEsV0FBWSxHQUFHLENBQUMsSUFBSTtBQUUxQyxZQUFJLE9BQU8sTUFBTSxVQUFVO0FBQ3pCLGVBQUssZUFBZSxDQUFDLEdBQUcsR0FBRyxHQUFHLEtBQUssS0FBSyxHQUFHO0FBRTNDLGNBQUksT0FBTyxLQUFLLElBQUksU0FBUyxhQUFhLGFBQWE7QUFDckQsaUJBQUssSUFBSSxTQUFTLFNBQVMsZ0JBQWdCLEdBQUcsT0FBTyxJQUFJLGFBQWEsR0FBRztBQUN6RSxpQkFBSyxJQUFJLFNBQVMsU0FBUyxnQkFBZ0IsR0FBRyxPQUFPLElBQUksYUFBYSxHQUFHO0FBQ3pFLGlCQUFLLElBQUksU0FBUyxTQUFTLGdCQUFnQixHQUFHLE9BQU8sSUFBSSxhQUFhLEdBQUc7QUFDekUsaUJBQUssSUFBSSxTQUFTLElBQUksZ0JBQWdCLEtBQUssT0FBTyxJQUFJLGFBQWEsR0FBRztBQUN0RSxpQkFBSyxJQUFJLFNBQVMsSUFBSSxnQkFBZ0IsS0FBSyxPQUFPLElBQUksYUFBYSxHQUFHO0FBQ3RFLGlCQUFLLElBQUksU0FBUyxJQUFJLGdCQUFnQixLQUFLLE9BQU8sSUFBSSxhQUFhLEdBQUc7QUFBQSxVQUN4RSxPQUFPO0FBQ0wsaUJBQUssSUFBSSxTQUFTLGVBQWUsR0FBRyxHQUFHLEdBQUcsS0FBSyxLQUFLLEdBQUc7QUFBQSxVQUN6RDtBQUFBLFFBQ0YsT0FBTztBQUNMLGlCQUFPO0FBQUEsUUFDVDtBQUVBLGVBQU87QUFBQSxNQUNUO0FBVUEsV0FBSyxVQUFVLE9BQVEsMEJBQVMsUUFBUTtBQUN0QyxlQUFPLFNBQVMsR0FBRztBQUNqQixjQUFJLE9BQU87QUFHWCxlQUFLLGVBQWUsRUFBRSxlQUFlLENBQUMsR0FBRyxHQUFHLENBQUM7QUFDN0MsZUFBSyxVQUFVLEVBQUUsVUFBVTtBQUMzQixlQUFLLE9BQU8sRUFBRSxPQUFPO0FBQ3JCLGVBQUssY0FBYztBQUFBLFlBQ2pCLGdCQUFnQixPQUFPLEVBQUUsbUJBQW1CLGNBQWMsRUFBRSxpQkFBaUI7QUFBQSxZQUM3RSxnQkFBZ0IsT0FBTyxFQUFFLG1CQUFtQixjQUFjLEVBQUUsaUJBQWlCO0FBQUEsWUFDN0UsZUFBZSxPQUFPLEVBQUUsa0JBQWtCLGNBQWMsRUFBRSxnQkFBZ0I7QUFBQSxZQUMxRSxlQUFlLE9BQU8sRUFBRSxrQkFBa0IsY0FBYyxFQUFFLGdCQUFnQjtBQUFBLFlBQzFFLGFBQWEsT0FBTyxFQUFFLGdCQUFnQixjQUFjLEVBQUUsY0FBYztBQUFBLFlBQ3BFLGNBQWMsT0FBTyxFQUFFLGlCQUFpQixjQUFjLEVBQUUsZUFBZTtBQUFBLFlBQ3ZFLGFBQWEsT0FBTyxFQUFFLGdCQUFnQixjQUFjLEVBQUUsY0FBYztBQUFBLFlBQ3BFLGVBQWUsT0FBTyxFQUFFLGtCQUFrQixjQUFjLEVBQUUsZ0JBQWdCO0FBQUEsVUFDNUU7QUFHQSxlQUFLLFlBQVksRUFBRSxXQUFXLENBQUMsRUFBQyxJQUFJLEVBQUUsU0FBUSxDQUFDLElBQUksQ0FBQztBQUNwRCxlQUFLLFNBQVMsRUFBRSxRQUFRLENBQUMsRUFBQyxJQUFJLEVBQUUsTUFBSyxDQUFDLElBQUksQ0FBQztBQUMzQyxlQUFLLGlCQUFpQixFQUFFLGdCQUFnQixDQUFDLEVBQUMsSUFBSSxFQUFFLGNBQWEsQ0FBQyxJQUFJLENBQUM7QUFHbkUsaUJBQU8sT0FBTyxLQUFLLE1BQU0sQ0FBQztBQUFBLFFBQzVCO0FBQUEsTUFDRixHQUFHLEtBQUssVUFBVSxJQUFJO0FBUXRCLFdBQUssVUFBVSxTQUFTLFNBQVMsS0FBSyxJQUFJO0FBQ3hDLFlBQUksT0FBTztBQUdYLFlBQUksQ0FBQyxLQUFLLFdBQVc7QUFDbkIsaUJBQU87QUFBQSxRQUNUO0FBR0EsWUFBSSxLQUFLLFdBQVcsVUFBVTtBQUM1QixlQUFLLE9BQU8sS0FBSztBQUFBLFlBQ2YsT0FBTztBQUFBLFlBQ1AsUUFBUSxXQUFXO0FBQ2pCLG1CQUFLLE9BQU8sS0FBSyxFQUFFO0FBQUEsWUFDckI7QUFBQSxVQUNGLENBQUM7QUFFRCxpQkFBTztBQUFBLFFBQ1Q7QUFHQSxZQUFJLGFBQWMsT0FBTyxPQUFPLElBQUksdUJBQXVCLGNBQWUsWUFBWTtBQUd0RixZQUFJLE9BQU8sT0FBTyxhQUFhO0FBRTdCLGNBQUksT0FBTyxRQUFRLFVBQVU7QUFDM0IsaUJBQUssVUFBVTtBQUNmLGlCQUFLLE9BQU8sQ0FBQyxLQUFLLEdBQUcsQ0FBQztBQUFBLFVBQ3hCLE9BQU87QUFDTCxtQkFBTyxLQUFLO0FBQUEsVUFDZDtBQUFBLFFBQ0Y7QUFHQSxZQUFJLE1BQU0sS0FBSyxhQUFhLEVBQUU7QUFDOUIsaUJBQVMsSUFBRSxHQUFHLElBQUUsSUFBSSxRQUFRLEtBQUs7QUFFL0IsY0FBSSxRQUFRLEtBQUssV0FBVyxJQUFJLENBQUMsQ0FBQztBQUVsQyxjQUFJLE9BQU87QUFDVCxnQkFBSSxPQUFPLFFBQVEsVUFBVTtBQUMzQixvQkFBTSxVQUFVO0FBQ2hCLG9CQUFNLE9BQU8sQ0FBQyxLQUFLLEdBQUcsQ0FBQztBQUV2QixrQkFBSSxNQUFNLE9BQU87QUFFZixzQkFBTSxZQUFZLGVBQWU7QUFHakMsb0JBQUksQ0FBQyxNQUFNLFdBQVcsQ0FBQyxNQUFNLFFBQVEsS0FBSztBQUN4Qyw4QkFBWSxPQUFPLFVBQVU7QUFBQSxnQkFDL0I7QUFFQSxvQkFBSSxlQUFlLFdBQVc7QUFDNUIsc0JBQUksT0FBTyxNQUFNLFFBQVEsY0FBYyxhQUFhO0FBQ2xELDBCQUFNLFFBQVEsVUFBVSxlQUFlLEtBQUssT0FBTyxJQUFJLFdBQVc7QUFDbEUsMEJBQU0sUUFBUSxVQUFVLGVBQWUsR0FBRyxPQUFPLElBQUksV0FBVztBQUNoRSwwQkFBTSxRQUFRLFVBQVUsZUFBZSxHQUFHLE9BQU8sSUFBSSxXQUFXO0FBQUEsa0JBQ2xFLE9BQU87QUFDTCwwQkFBTSxRQUFRLFlBQVksS0FBSyxHQUFHLENBQUM7QUFBQSxrQkFDckM7QUFBQSxnQkFDRixPQUFPO0FBQ0wsd0JBQU0sUUFBUSxJQUFJLGVBQWUsS0FBSyxPQUFPLElBQUksV0FBVztBQUFBLGdCQUM5RDtBQUFBLGNBQ0Y7QUFFQSxtQkFBSyxNQUFNLFVBQVUsTUFBTSxHQUFHO0FBQUEsWUFDaEMsT0FBTztBQUNMLHFCQUFPLE1BQU07QUFBQSxZQUNmO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVVBLFdBQUssVUFBVSxNQUFNLFNBQVMsR0FBRyxHQUFHLEdBQUcsSUFBSTtBQUN6QyxZQUFJLE9BQU87QUFHWCxZQUFJLENBQUMsS0FBSyxXQUFXO0FBQ25CLGlCQUFPO0FBQUEsUUFDVDtBQUdBLFlBQUksS0FBSyxXQUFXLFVBQVU7QUFDNUIsZUFBSyxPQUFPLEtBQUs7QUFBQSxZQUNmLE9BQU87QUFBQSxZQUNQLFFBQVEsV0FBVztBQUNqQixtQkFBSyxJQUFJLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxZQUN0QjtBQUFBLFVBQ0YsQ0FBQztBQUVELGlCQUFPO0FBQUEsUUFDVDtBQUdBLFlBQUssT0FBTyxNQUFNLFdBQVksSUFBSTtBQUNsQyxZQUFLLE9BQU8sTUFBTSxXQUFZLE9BQU87QUFHckMsWUFBSSxPQUFPLE9BQU8sYUFBYTtBQUU3QixjQUFJLE9BQU8sTUFBTSxVQUFVO0FBQ3pCLGlCQUFLLE9BQU8sQ0FBQyxHQUFHLEdBQUcsQ0FBQztBQUFBLFVBQ3RCLE9BQU87QUFDTCxtQkFBTyxLQUFLO0FBQUEsVUFDZDtBQUFBLFFBQ0Y7QUFHQSxZQUFJLE1BQU0sS0FBSyxhQUFhLEVBQUU7QUFDOUIsaUJBQVMsSUFBRSxHQUFHLElBQUUsSUFBSSxRQUFRLEtBQUs7QUFFL0IsY0FBSSxRQUFRLEtBQUssV0FBVyxJQUFJLENBQUMsQ0FBQztBQUVsQyxjQUFJLE9BQU87QUFDVCxnQkFBSSxPQUFPLE1BQU0sVUFBVTtBQUN6QixvQkFBTSxPQUFPLENBQUMsR0FBRyxHQUFHLENBQUM7QUFFckIsa0JBQUksTUFBTSxPQUFPO0FBRWYsb0JBQUksQ0FBQyxNQUFNLFdBQVcsTUFBTSxRQUFRLEtBQUs7QUFDdkMsOEJBQVksT0FBTyxTQUFTO0FBQUEsZ0JBQzlCO0FBRUEsb0JBQUksT0FBTyxNQUFNLFFBQVEsY0FBYyxhQUFhO0FBQ2xELHdCQUFNLFFBQVEsVUFBVSxlQUFlLEdBQUcsT0FBTyxJQUFJLFdBQVc7QUFDaEUsd0JBQU0sUUFBUSxVQUFVLGVBQWUsR0FBRyxPQUFPLElBQUksV0FBVztBQUNoRSx3QkFBTSxRQUFRLFVBQVUsZUFBZSxHQUFHLE9BQU8sSUFBSSxXQUFXO0FBQUEsZ0JBQ2xFLE9BQU87QUFDTCx3QkFBTSxRQUFRLFlBQVksR0FBRyxHQUFHLENBQUM7QUFBQSxnQkFDbkM7QUFBQSxjQUNGO0FBRUEsbUJBQUssTUFBTSxPQUFPLE1BQU0sR0FBRztBQUFBLFlBQzdCLE9BQU87QUFDTCxxQkFBTyxNQUFNO0FBQUEsWUFDZjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFZQSxXQUFLLFVBQVUsY0FBYyxTQUFTLEdBQUcsR0FBRyxHQUFHLElBQUk7QUFDakQsWUFBSSxPQUFPO0FBR1gsWUFBSSxDQUFDLEtBQUssV0FBVztBQUNuQixpQkFBTztBQUFBLFFBQ1Q7QUFHQSxZQUFJLEtBQUssV0FBVyxVQUFVO0FBQzVCLGVBQUssT0FBTyxLQUFLO0FBQUEsWUFDZixPQUFPO0FBQUEsWUFDUCxRQUFRLFdBQVc7QUFDakIsbUJBQUssWUFBWSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsWUFDOUI7QUFBQSxVQUNGLENBQUM7QUFFRCxpQkFBTztBQUFBLFFBQ1Q7QUFHQSxZQUFLLE9BQU8sTUFBTSxXQUFZLEtBQUssYUFBYSxDQUFDLElBQUk7QUFDckQsWUFBSyxPQUFPLE1BQU0sV0FBWSxLQUFLLGFBQWEsQ0FBQyxJQUFJO0FBR3JELFlBQUksT0FBTyxPQUFPLGFBQWE7QUFFN0IsY0FBSSxPQUFPLE1BQU0sVUFBVTtBQUN6QixpQkFBSyxlQUFlLENBQUMsR0FBRyxHQUFHLENBQUM7QUFBQSxVQUM5QixPQUFPO0FBQ0wsbUJBQU8sS0FBSztBQUFBLFVBQ2Q7QUFBQSxRQUNGO0FBR0EsWUFBSSxNQUFNLEtBQUssYUFBYSxFQUFFO0FBQzlCLGlCQUFTLElBQUUsR0FBRyxJQUFFLElBQUksUUFBUSxLQUFLO0FBRS9CLGNBQUksUUFBUSxLQUFLLFdBQVcsSUFBSSxDQUFDLENBQUM7QUFFbEMsY0FBSSxPQUFPO0FBQ1QsZ0JBQUksT0FBTyxNQUFNLFVBQVU7QUFDekIsb0JBQU0sZUFBZSxDQUFDLEdBQUcsR0FBRyxDQUFDO0FBRTdCLGtCQUFJLE1BQU0sT0FBTztBQUVmLG9CQUFJLENBQUMsTUFBTSxTQUFTO0FBRWxCLHNCQUFJLENBQUMsTUFBTSxNQUFNO0FBQ2YsMEJBQU0sT0FBTyxLQUFLLFFBQVEsQ0FBQyxHQUFHLEdBQUcsSUFBSTtBQUFBLGtCQUN2QztBQUVBLDhCQUFZLE9BQU8sU0FBUztBQUFBLGdCQUM5QjtBQUVBLG9CQUFJLE9BQU8sTUFBTSxRQUFRLGlCQUFpQixhQUFhO0FBQ3JELHdCQUFNLFFBQVEsYUFBYSxlQUFlLEdBQUcsT0FBTyxJQUFJLFdBQVc7QUFDbkUsd0JBQU0sUUFBUSxhQUFhLGVBQWUsR0FBRyxPQUFPLElBQUksV0FBVztBQUNuRSx3QkFBTSxRQUFRLGFBQWEsZUFBZSxHQUFHLE9BQU8sSUFBSSxXQUFXO0FBQUEsZ0JBQ3JFLE9BQU87QUFDTCx3QkFBTSxRQUFRLGVBQWUsR0FBRyxHQUFHLENBQUM7QUFBQSxnQkFDdEM7QUFBQSxjQUNGO0FBRUEsbUJBQUssTUFBTSxlQUFlLE1BQU0sR0FBRztBQUFBLFlBQ3JDLE9BQU87QUFDTCxxQkFBTyxNQUFNO0FBQUEsWUFDZjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFnQ0EsV0FBSyxVQUFVLGFBQWEsV0FBVztBQUNyQyxZQUFJLE9BQU87QUFDWCxZQUFJLE9BQU87QUFDWCxZQUFJLEdBQUcsSUFBSTtBQUdYLFlBQUksQ0FBQyxLQUFLLFdBQVc7QUFDbkIsaUJBQU87QUFBQSxRQUNUO0FBR0EsWUFBSSxLQUFLLFdBQVcsR0FBRztBQUVyQixpQkFBTyxLQUFLO0FBQUEsUUFDZCxXQUFXLEtBQUssV0FBVyxHQUFHO0FBQzVCLGNBQUksT0FBTyxLQUFLLENBQUMsTUFBTSxVQUFVO0FBQy9CLGdCQUFJLEtBQUssQ0FBQztBQUdWLGdCQUFJLE9BQU8sT0FBTyxhQUFhO0FBQzdCLGtCQUFJLENBQUMsRUFBRSxZQUFZO0FBQ2pCLGtCQUFFLGFBQWE7QUFBQSxrQkFDYixnQkFBZ0IsRUFBRTtBQUFBLGtCQUNsQixnQkFBZ0IsRUFBRTtBQUFBLGtCQUNsQixlQUFlLEVBQUU7QUFBQSxrQkFDakIsZUFBZSxFQUFFO0FBQUEsa0JBQ2pCLGFBQWEsRUFBRTtBQUFBLGtCQUNmLGFBQWEsRUFBRTtBQUFBLGtCQUNmLGVBQWUsRUFBRTtBQUFBLGtCQUNqQixjQUFjLEVBQUU7QUFBQSxnQkFDbEI7QUFBQSxjQUNGO0FBRUEsbUJBQUssY0FBYztBQUFBLGdCQUNqQixnQkFBZ0IsT0FBTyxFQUFFLFdBQVcsbUJBQW1CLGNBQWMsRUFBRSxXQUFXLGlCQUFpQixLQUFLO0FBQUEsZ0JBQ3hHLGdCQUFnQixPQUFPLEVBQUUsV0FBVyxtQkFBbUIsY0FBYyxFQUFFLFdBQVcsaUJBQWlCLEtBQUs7QUFBQSxnQkFDeEcsZUFBZSxPQUFPLEVBQUUsV0FBVyxrQkFBa0IsY0FBYyxFQUFFLFdBQVcsZ0JBQWdCLEtBQUs7QUFBQSxnQkFDckcsZUFBZSxPQUFPLEVBQUUsV0FBVyxrQkFBa0IsY0FBYyxFQUFFLFdBQVcsZ0JBQWdCLEtBQUs7QUFBQSxnQkFDckcsYUFBYSxPQUFPLEVBQUUsV0FBVyxnQkFBZ0IsY0FBYyxFQUFFLFdBQVcsY0FBYyxLQUFLO0FBQUEsZ0JBQy9GLGFBQWEsT0FBTyxFQUFFLFdBQVcsZ0JBQWdCLGNBQWMsRUFBRSxXQUFXLGNBQWMsS0FBSztBQUFBLGdCQUMvRixlQUFlLE9BQU8sRUFBRSxXQUFXLGtCQUFrQixjQUFjLEVBQUUsV0FBVyxnQkFBZ0IsS0FBSztBQUFBLGdCQUNyRyxjQUFjLE9BQU8sRUFBRSxXQUFXLGlCQUFpQixjQUFjLEVBQUUsV0FBVyxlQUFlLEtBQUs7QUFBQSxjQUNwRztBQUFBLFlBQ0Y7QUFBQSxVQUNGLE9BQU87QUFFTCxvQkFBUSxLQUFLLFdBQVcsU0FBUyxLQUFLLENBQUMsR0FBRyxFQUFFLENBQUM7QUFDN0MsbUJBQU8sUUFBUSxNQUFNLGNBQWMsS0FBSztBQUFBLFVBQzFDO0FBQUEsUUFDRixXQUFXLEtBQUssV0FBVyxHQUFHO0FBQzVCLGNBQUksS0FBSyxDQUFDO0FBQ1YsZUFBSyxTQUFTLEtBQUssQ0FBQyxHQUFHLEVBQUU7QUFBQSxRQUMzQjtBQUdBLFlBQUksTUFBTSxLQUFLLGFBQWEsRUFBRTtBQUM5QixpQkFBUyxJQUFFLEdBQUcsSUFBRSxJQUFJLFFBQVEsS0FBSztBQUMvQixrQkFBUSxLQUFLLFdBQVcsSUFBSSxDQUFDLENBQUM7QUFFOUIsY0FBSSxPQUFPO0FBRVQsZ0JBQUksS0FBSyxNQUFNO0FBQ2YsaUJBQUs7QUFBQSxjQUNILGdCQUFnQixPQUFPLEVBQUUsbUJBQW1CLGNBQWMsRUFBRSxpQkFBaUIsR0FBRztBQUFBLGNBQ2hGLGdCQUFnQixPQUFPLEVBQUUsbUJBQW1CLGNBQWMsRUFBRSxpQkFBaUIsR0FBRztBQUFBLGNBQ2hGLGVBQWUsT0FBTyxFQUFFLGtCQUFrQixjQUFjLEVBQUUsZ0JBQWdCLEdBQUc7QUFBQSxjQUM3RSxlQUFlLE9BQU8sRUFBRSxrQkFBa0IsY0FBYyxFQUFFLGdCQUFnQixHQUFHO0FBQUEsY0FDN0UsYUFBYSxPQUFPLEVBQUUsZ0JBQWdCLGNBQWMsRUFBRSxjQUFjLEdBQUc7QUFBQSxjQUN2RSxhQUFhLE9BQU8sRUFBRSxnQkFBZ0IsY0FBYyxFQUFFLGNBQWMsR0FBRztBQUFBLGNBQ3ZFLGVBQWUsT0FBTyxFQUFFLGtCQUFrQixjQUFjLEVBQUUsZ0JBQWdCLEdBQUc7QUFBQSxjQUM3RSxjQUFjLE9BQU8sRUFBRSxpQkFBaUIsY0FBYyxFQUFFLGVBQWUsR0FBRztBQUFBLFlBQzVFO0FBR0EsZ0JBQUksU0FBUyxNQUFNO0FBQ25CLGdCQUFJLENBQUMsUUFBUTtBQUVYLGtCQUFJLENBQUMsTUFBTSxNQUFNO0FBQ2Ysc0JBQU0sT0FBTyxLQUFLLFFBQVEsQ0FBQyxHQUFHLEdBQUcsSUFBSTtBQUFBLGNBQ3ZDO0FBR0EsMEJBQVksT0FBTyxTQUFTO0FBQzVCLHVCQUFTLE1BQU07QUFBQSxZQUNqQjtBQUdBLG1CQUFPLGlCQUFpQixHQUFHO0FBQzNCLG1CQUFPLGlCQUFpQixHQUFHO0FBQzNCLG1CQUFPLGdCQUFnQixHQUFHO0FBQzFCLG1CQUFPLGdCQUFnQixHQUFHO0FBQzFCLG1CQUFPLGNBQWMsR0FBRztBQUN4QixtQkFBTyxjQUFjLEdBQUc7QUFDeEIsbUJBQU8sZ0JBQWdCLEdBQUc7QUFDMUIsbUJBQU8sZUFBZSxHQUFHO0FBQUEsVUFDM0I7QUFBQSxRQUNGO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFVQSxZQUFNLFVBQVUsT0FBUSwwQkFBUyxRQUFRO0FBQ3ZDLGVBQU8sV0FBVztBQUNoQixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSztBQUdsQixlQUFLLGVBQWUsT0FBTztBQUMzQixlQUFLLFVBQVUsT0FBTztBQUN0QixlQUFLLE9BQU8sT0FBTztBQUNuQixlQUFLLGNBQWMsT0FBTztBQUcxQixpQkFBTyxLQUFLLElBQUk7QUFHaEIsY0FBSSxLQUFLLFNBQVM7QUFDaEIsbUJBQU8sT0FBTyxLQUFLLE9BQU87QUFBQSxVQUM1QixXQUFXLEtBQUssTUFBTTtBQUNwQixtQkFBTyxJQUFJLEtBQUssS0FBSyxDQUFDLEdBQUcsS0FBSyxLQUFLLENBQUMsR0FBRyxLQUFLLEtBQUssQ0FBQyxHQUFHLEtBQUssR0FBRztBQUFBLFVBQy9EO0FBQUEsUUFDRjtBQUFBLE1BQ0YsR0FBRyxNQUFNLFVBQVUsSUFBSTtBQU92QixZQUFNLFVBQVUsUUFBUywwQkFBUyxRQUFRO0FBQ3hDLGVBQU8sV0FBVztBQUNoQixjQUFJLE9BQU87QUFDWCxjQUFJLFNBQVMsS0FBSztBQUdsQixlQUFLLGVBQWUsT0FBTztBQUMzQixlQUFLLFVBQVUsT0FBTztBQUN0QixlQUFLLE9BQU8sT0FBTztBQUNuQixlQUFLLGNBQWMsT0FBTztBQUcxQixjQUFJLEtBQUssU0FBUztBQUNoQixtQkFBTyxPQUFPLEtBQUssT0FBTztBQUFBLFVBQzVCLFdBQVcsS0FBSyxNQUFNO0FBQ3BCLG1CQUFPLElBQUksS0FBSyxLQUFLLENBQUMsR0FBRyxLQUFLLEtBQUssQ0FBQyxHQUFHLEtBQUssS0FBSyxDQUFDLEdBQUcsS0FBSyxHQUFHO0FBQUEsVUFDL0QsV0FBVyxLQUFLLFNBQVM7QUFFdkIsaUJBQUssUUFBUSxXQUFXLENBQUM7QUFDekIsaUJBQUssVUFBVTtBQUNmLG1CQUFPLGVBQWUsSUFBSTtBQUFBLFVBQzVCO0FBR0EsaUJBQU8sT0FBTyxLQUFLLElBQUk7QUFBQSxRQUN6QjtBQUFBLE1BQ0YsR0FBRyxNQUFNLFVBQVUsS0FBSztBQVV4QixVQUFJLGNBQWMsU0FBUyxPQUFPLE1BQU07QUFDdEMsZUFBTyxRQUFRO0FBR2YsWUFBSSxTQUFTLFdBQVc7QUFDdEIsZ0JBQU0sVUFBVSxPQUFPLElBQUksYUFBYTtBQUN4QyxnQkFBTSxRQUFRLGlCQUFpQixNQUFNLFlBQVk7QUFDakQsZ0JBQU0sUUFBUSxpQkFBaUIsTUFBTSxZQUFZO0FBQ2pELGdCQUFNLFFBQVEsZ0JBQWdCLE1BQU0sWUFBWTtBQUNoRCxnQkFBTSxRQUFRLGdCQUFnQixNQUFNLFlBQVk7QUFDaEQsZ0JBQU0sUUFBUSxjQUFjLE1BQU0sWUFBWTtBQUM5QyxnQkFBTSxRQUFRLGNBQWMsTUFBTSxZQUFZO0FBQzlDLGdCQUFNLFFBQVEsZ0JBQWdCLE1BQU0sWUFBWTtBQUNoRCxnQkFBTSxRQUFRLGVBQWUsTUFBTSxZQUFZO0FBRS9DLGNBQUksT0FBTyxNQUFNLFFBQVEsY0FBYyxhQUFhO0FBQ2xELGtCQUFNLFFBQVEsVUFBVSxlQUFlLE1BQU0sS0FBSyxDQUFDLEdBQUcsT0FBTyxJQUFJLFdBQVc7QUFDNUUsa0JBQU0sUUFBUSxVQUFVLGVBQWUsTUFBTSxLQUFLLENBQUMsR0FBRyxPQUFPLElBQUksV0FBVztBQUM1RSxrQkFBTSxRQUFRLFVBQVUsZUFBZSxNQUFNLEtBQUssQ0FBQyxHQUFHLE9BQU8sSUFBSSxXQUFXO0FBQUEsVUFDOUUsT0FBTztBQUNMLGtCQUFNLFFBQVEsWUFBWSxNQUFNLEtBQUssQ0FBQyxHQUFHLE1BQU0sS0FBSyxDQUFDLEdBQUcsTUFBTSxLQUFLLENBQUMsQ0FBQztBQUFBLFVBQ3ZFO0FBRUEsY0FBSSxPQUFPLE1BQU0sUUFBUSxpQkFBaUIsYUFBYTtBQUNyRCxrQkFBTSxRQUFRLGFBQWEsZUFBZSxNQUFNLGFBQWEsQ0FBQyxHQUFHLE9BQU8sSUFBSSxXQUFXO0FBQ3ZGLGtCQUFNLFFBQVEsYUFBYSxlQUFlLE1BQU0sYUFBYSxDQUFDLEdBQUcsT0FBTyxJQUFJLFdBQVc7QUFDdkYsa0JBQU0sUUFBUSxhQUFhLGVBQWUsTUFBTSxhQUFhLENBQUMsR0FBRyxPQUFPLElBQUksV0FBVztBQUFBLFVBQ3pGLE9BQU87QUFDTCxrQkFBTSxRQUFRLGVBQWUsTUFBTSxhQUFhLENBQUMsR0FBRyxNQUFNLGFBQWEsQ0FBQyxHQUFHLE1BQU0sYUFBYSxDQUFDLENBQUM7QUFBQSxVQUNsRztBQUFBLFFBQ0YsT0FBTztBQUNMLGdCQUFNLFVBQVUsT0FBTyxJQUFJLG1CQUFtQjtBQUM5QyxnQkFBTSxRQUFRLElBQUksZUFBZSxNQUFNLFNBQVMsT0FBTyxJQUFJLFdBQVc7QUFBQSxRQUN4RTtBQUVBLGNBQU0sUUFBUSxRQUFRLE1BQU0sS0FBSztBQUdqQyxZQUFJLENBQUMsTUFBTSxTQUFTO0FBQ2xCLGdCQUFNLFFBQVEsTUFBTSxNQUFNLEtBQUssSUFBSSxFQUFFLEtBQUssTUFBTSxLQUFLLElBQUk7QUFBQSxRQUMzRDtBQUFBLE1BQ0Y7QUFBQSxJQUNGLEdBQUc7QUFBQTtBQUFBOzs7QUMvcUdILFlBQVlDLFlBQVc7QUFDdkIsU0FBUyxzQkFBc0I7QUFDL0IsU0FBUyxrQkFBa0I7QUFDM0IsU0FBUyx1QkFBdUI7QUFDaEMsU0FBUyxrQkFBa0I7OztBQ0ozQixvQkFBNkI7QUFJdEIsSUFBTSxlQUFOLE1BQW1CO0FBQUEsRUFDaEIsTUFBb0M7QUFBQSxFQUNwQyxNQUE0QixDQUFDO0FBQUEsRUFDN0IsY0FBdUI7QUFBQSxFQUN2QixVQUFVO0FBQUEsRUFDVixRQUFRO0FBQUEsRUFFVCxpQkFBdUI7QUFDNUIsUUFBSSxLQUFLLFFBQVM7QUFDbEIsU0FBSyxVQUFVO0FBRWYsUUFBSTtBQUNGLFdBQUssTUFBTTtBQUFBLFFBQ1QsT0FBTyxJQUFJLG1CQUFLLEVBQUUsS0FBSyxDQUFDLDRCQUE0QixHQUFHLE1BQU0sTUFBTSxRQUFRLEtBQUssQ0FBQztBQUFBLFFBQ2pGLE1BQU0sSUFBSSxtQkFBSyxFQUFFLEtBQUssQ0FBQywyQkFBMkIsR0FBRyxNQUFNLE1BQU0sUUFBUSxFQUFJLENBQUM7QUFBQSxRQUM5RSxZQUFZLElBQUksbUJBQUssRUFBRSxLQUFLLENBQUMsaUNBQWlDLEdBQUcsTUFBTSxNQUFNLFFBQVEsRUFBSSxDQUFDO0FBQUEsTUFDNUY7QUFFQSxZQUFNLFdBQVcsQ0FBQyxTQUFTLFFBQVEsVUFBVSxRQUFRLFdBQVcsU0FBUztBQUN6RSxpQkFBVyxRQUFRLFVBQVU7QUFDM0IsYUFBSyxJQUFJLElBQUksSUFBSSxJQUFJLG1CQUFLO0FBQUEsVUFDeEIsS0FBSyxDQUFDLG9CQUFvQixJQUFJLE1BQU07QUFBQSxVQUNwQyxRQUFRLFNBQVMsWUFBWSxPQUFPO0FBQUEsUUFDdEMsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLElBQUksTUFBTSxLQUFLO0FBQ3BCLFdBQUssSUFBSSxLQUFLLEtBQUs7QUFDbkIsV0FBSyxJQUFJLFdBQVcsS0FBSztBQUN6QixXQUFLLGlCQUFpQixJQUFJO0FBQUEsSUFDNUIsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBQUEsRUFFTyxRQUFRLE1BQXFCO0FBQ2xDLFFBQUksS0FBSyxnQkFBZ0IsS0FBTTtBQUMvQixTQUFLLGNBQWM7QUFDbkIsU0FBSyxpQkFBaUIsS0FBSztBQUFBLEVBQzdCO0FBQUEsRUFFUSxpQkFBaUIsV0FBMEI7QUFDakQsUUFBSSxDQUFDLEtBQUssSUFBSztBQUNmLFVBQU0sU0FBa0M7QUFBQSxNQUN0QyxPQUFPLEtBQUssZ0JBQWdCLFVBQVUsT0FBTztBQUFBLE1BQzdDLE1BQU0sS0FBSyxnQkFBZ0IsU0FBUyxPQUFPO0FBQUEsTUFDM0MsWUFBWSxLQUFLLGdCQUFnQixlQUFlLE9BQU87QUFBQSxJQUN6RDtBQUNBLFVBQU0sS0FBSyxZQUFZLEtBQUs7QUFDNUIsSUFBQyxPQUFPLEtBQUssS0FBSyxHQUFHLEVBQWdCLFFBQVEsQ0FBQyxNQUFNO0FBQ2xELFlBQU0sUUFBUSxLQUFLLElBQUssQ0FBQztBQUN6QixZQUFNLEtBQUssTUFBTSxPQUFPLEdBQUcsT0FBTyxDQUFDLEdBQUcsRUFBRTtBQUFBLElBQzFDLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFTyxRQUFRLE1BQTBFO0FBQ3ZGLFFBQUksQ0FBQyxLQUFLLFdBQVcsS0FBSyxNQUFPO0FBQ2pDLFFBQUk7QUFDRixXQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7QUFBQSxJQUN2QixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFBQSxFQUVPLGFBQXNCO0FBQzNCLFNBQUssUUFBUSxDQUFDLEtBQUs7QUFDbkIsUUFBSTtBQUNGLDJCQUFPLEtBQUssS0FBSyxLQUFLO0FBQUEsSUFDeEIsUUFBUTtBQUFBLElBRVI7QUFDQSxXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQUEsRUFFTyxVQUFtQjtBQUN4QixXQUFPLEtBQUs7QUFBQSxFQUNkO0FBQ0Y7OztBQ2pGQSxJQUFNLGNBQWMsb0JBQUksSUFBcUI7QUFRN0MsSUFBTSxrQkFBZ0M7QUFBQSxFQUNwQyxpQkFBaUI7QUFBQSxFQUNqQixXQUFXO0FBQUEsRUFDWCxrQkFBa0IsQ0FBQztBQUNyQjtBQUVBLGVBQXNCLGNBQXFDO0FBQ3pELFFBQU0sVUFBVSxPQUFPLFlBQVk7QUFDbkMsTUFBSSxTQUFTO0FBQ1gsUUFBSTtBQUNGLFlBQU0sTUFBTSxNQUFNLFFBQVEsS0FBSztBQUFBLFFBQzdCLFFBQVEsSUFBa0MsbUJBQW1CLElBQUk7QUFBQSxRQUNqRSxJQUFJLFFBQWMsQ0FBQyxZQUFZLFdBQVcsTUFBTSxRQUFRLElBQUksR0FBRyxHQUFHLENBQUM7QUFBQSxNQUNyRSxDQUFDO0FBQ0QsVUFBSSxPQUFPLE9BQU8sUUFBUSxVQUFVO0FBQ2xDLGVBQU87QUFBQSxVQUNMLGlCQUNFLE9BQU8sSUFBSSxvQkFBb0IsWUFBWSxPQUFPLFNBQVMsSUFBSSxlQUFlLElBQzFFLElBQUksa0JBQ0o7QUFBQSxVQUNOLFdBQ0UsT0FBTyxJQUFJLGNBQWMsWUFBWSxPQUFPLFNBQVMsSUFBSSxTQUFTLElBQzlELElBQUksWUFDSjtBQUFBLFVBQ04sa0JBQWtCLE1BQU0sUUFBUSxJQUFJLGdCQUFnQixJQUNoRCxJQUFJLGlCQUFpQixPQUFPLENBQUMsTUFBbUIsT0FBTyxNQUFNLFFBQVEsSUFDckUsQ0FBQztBQUFBLFFBQ1A7QUFBQSxNQUNGO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFDQSxRQUFNLE1BQU0sWUFBWSxJQUFJLGlCQUFpQjtBQUM3QyxTQUFPLE1BQU0sRUFBRSxHQUFHLGlCQUFpQixHQUFHLElBQUksSUFBSSxFQUFFLEdBQUcsZ0JBQWdCO0FBQ3JFO0FBRUEsZUFBc0IsWUFBWSxTQUFzQztBQUN0RSxjQUFZLElBQUksbUJBQW1CLE9BQU87QUFDMUMsUUFBTSxVQUFVLE9BQU8sWUFBWTtBQUNuQyxNQUFJLFNBQVM7QUFDWCxRQUFJO0FBQ0YsWUFBTSxRQUFRLElBQUksbUJBQW1CLE9BQU87QUFBQSxJQUM5QyxRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFDRjtBQUVPLFNBQVMsaUJBQWlCLFVBQWdEO0FBQy9FLE1BQUk7QUFDRixXQUFPLFlBQVksU0FBUyxZQUFZLFFBQVE7QUFBQSxFQUNsRCxRQUFRO0FBQUEsRUFFUjtBQUNGOzs7QUM3RE8sSUFBTSxrQkFBa0I7QUFBQSxFQUM3QjtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUNGO0FBRU8sSUFBTSxnQkFBZ0I7QUFBQSxFQUMzQjtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUNGO0FBRU8sSUFBTSxnQkFBc0M7QUFBQTtBQUFBLEVBRWpEO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsTUFDVDtBQUFBLFFBQ0UsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLE1BQ1Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxNQUNUO0FBQUEsUUFDRSxRQUFRO0FBQUEsUUFDUixRQUFRO0FBQUEsTUFDVjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1Q7QUFBQSxRQUNFLFFBQVE7QUFBQSxRQUNSLFFBQVE7QUFBQSxNQUNWO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsTUFDVDtBQUFBLFFBQ0UsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLE1BQ1Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUFBO0FBQUEsRUFHQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLG9DQUFvQyxRQUFRLGdCQUFnQjtBQUFBLE1BQ3RFLEVBQUUsUUFBUSwrQkFBK0IsUUFBUSxnQkFBZ0I7QUFBQSxNQUNqRSxFQUFFLFFBQVEsNkJBQTZCLFFBQVEsZ0JBQWdCO0FBQUEsTUFDL0QsRUFBRSxRQUFRLHdDQUF3QyxRQUFRLGdCQUFnQjtBQUFBLE1BQzFFLEVBQUUsUUFBUSxtQ0FBbUMsUUFBUSxnQkFBZ0I7QUFBQSxNQUNyRSxFQUFFLFFBQVEsbUNBQW1DLFFBQVEsZ0JBQWdCO0FBQUEsSUFDdkU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLGlDQUFpQyxRQUFRLGdCQUFnQjtBQUFBLE1BQ25FLEVBQUUsUUFBUSxpQ0FBaUMsUUFBUSxnQkFBZ0I7QUFBQSxNQUNuRSxFQUFFLFFBQVEseUNBQXlDLFFBQVEsZ0JBQWdCO0FBQUEsTUFDM0UsRUFBRSxRQUFRLHVDQUF1QyxRQUFRLGdCQUFnQjtBQUFBLElBQzNFO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULGNBQWM7QUFBQSxJQUNkLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxNQUNULEVBQUUsUUFBUSw4QkFBOEIsUUFBUSxhQUFhO0FBQUEsTUFDN0QsRUFBRSxRQUFRLGdDQUFnQyxRQUFRLGFBQWE7QUFBQSxNQUMvRCxFQUFFLFFBQVEsK0JBQStCLFFBQVEsYUFBYTtBQUFBLE1BQzlELEVBQUUsUUFBUSxvQ0FBb0MsUUFBUSxhQUFhO0FBQUEsTUFDbkUsRUFBRSxRQUFRLDJCQUEyQixRQUFRLGFBQWE7QUFBQSxJQUM1RDtBQUFBLEVBQ0Y7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixNQUFNO0FBQUEsSUFDTixNQUFNO0FBQUEsSUFDTixTQUFTO0FBQUEsSUFDVCxjQUFjO0FBQUEsSUFDZCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsTUFDVCxFQUFFLFFBQVEsbUNBQW1DLFFBQVEsZ0JBQWdCO0FBQUEsTUFDckUsRUFBRSxRQUFRLGtDQUFrQyxRQUFRLGdCQUFnQjtBQUFBLE1BQ3BFLEVBQUUsUUFBUSxrQ0FBa0MsUUFBUSxnQkFBZ0I7QUFBQSxNQUNwRSxFQUFFLFFBQVEsaUNBQWlDLFFBQVEsZ0JBQWdCO0FBQUEsSUFDckU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLDhCQUE4QixRQUFRLGtCQUFrQjtBQUFBLE1BQ2xFLEVBQUUsUUFBUSwyQkFBMkIsUUFBUSxrQkFBa0I7QUFBQSxNQUMvRCxFQUFFLFFBQVEsbUNBQW1DLFFBQVEsa0JBQWtCO0FBQUEsSUFDekU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLHVCQUF1QixRQUFRLGdCQUFnQjtBQUFBLE1BQ3pELEVBQUUsUUFBUSw0QkFBNEIsUUFBUSxnQkFBZ0I7QUFBQSxNQUM5RCxFQUFFLFFBQVEsZ0NBQWdDLFFBQVEsZ0JBQWdCO0FBQUEsSUFDcEU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLHVDQUF1QyxRQUFRLGtCQUFrQjtBQUFBLElBQzdFO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULGNBQWM7QUFBQSxJQUNkLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxNQUNULEVBQUUsUUFBUSxvQ0FBb0MsUUFBUSxZQUFZO0FBQUEsSUFDcEU7QUFBQSxFQUNGO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsV0FBVztBQUFBLElBQ1gsV0FBVztBQUFBLE1BQ1QsRUFBRSxRQUFRLG9DQUFvQyxRQUFRLDJCQUEyQjtBQUFBLElBQ25GO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQSxJQUNULFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxNQUNULEVBQUUsUUFBUSwrQkFBK0IsUUFBUSxXQUFXO0FBQUEsTUFDNUQsRUFBRSxRQUFRLGlEQUFpRCxRQUFRLFdBQVc7QUFBQSxJQUNoRjtBQUFBLEVBQ0Y7QUFDRjtBQUVPLFNBQVMsc0JBQXNCLEtBQXlCLE1BQXdCO0FBQ3JGLE1BQUksSUFBSSxTQUFTLFdBQVc7QUFDMUIsV0FBTyxDQUFDLEdBQUcsZUFBZTtBQUFBLEVBQzVCO0FBQ0EsUUFBTSxPQUFPLGNBQWMsT0FBTyxDQUFDLE1BQU0sTUFBTSxJQUFJLElBQUk7QUFFdkQsUUFBTSxPQUFPLENBQUMsR0FBRyxJQUFJO0FBQ3JCLE1BQUksSUFBSSxPQUFPLElBQUksS0FBSyxTQUFTO0FBQ2pDLFdBQVMsSUFBSSxLQUFLLFNBQVMsR0FBRyxJQUFJLEdBQUcsS0FBSztBQUN4QyxRQUFLLElBQUksVUFBVSxlQUFnQjtBQUNuQyxVQUFNLElBQUksS0FBSyxJQUFJO0FBQ25CLEtBQUMsS0FBSyxDQUFDLEdBQUcsS0FBSyxDQUFDLENBQUMsSUFBSSxDQUFDLEtBQUssQ0FBQyxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQUEsRUFDeEM7QUFDQSxRQUFNLFVBQVUsQ0FBQyxJQUFJLE1BQU0sS0FBSyxDQUFDLEdBQUcsS0FBSyxDQUFDLEdBQUcsS0FBSyxDQUFDLENBQUM7QUFDcEQsV0FBUyxJQUFJLFFBQVEsU0FBUyxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzNDLFFBQUssSUFBSSxVQUFVLGVBQWdCO0FBQ25DLFVBQU0sSUFBSSxLQUFLLElBQUk7QUFDbkIsS0FBQyxRQUFRLENBQUMsR0FBRyxRQUFRLENBQUMsQ0FBQyxJQUFJLENBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxDQUFDLENBQUM7QUFBQSxFQUNwRDtBQUNBLFNBQU87QUFDVDs7O0FDN1BPLFNBQVMsb0JBQ2QsS0FDQSxJQUNBLEdBQ0EsR0FDQSxHQUNNO0FBQ04sTUFBSSxVQUFVLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFHeEIsUUFBTSxPQUFPLElBQUkscUJBQXFCLElBQUksTUFBTSxJQUFJLE1BQU0sSUFBSSxNQUFNLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxJQUFJO0FBQzlGLE9BQUssYUFBYSxHQUFHLFNBQVM7QUFDOUIsT0FBSyxhQUFhLE1BQU0sU0FBUztBQUNqQyxPQUFLLGFBQWEsR0FBRyxTQUFTO0FBQzlCLE1BQUksWUFBWTtBQUNoQixNQUFJLFNBQVMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUd2QixNQUFJLGNBQWM7QUFDbEIsTUFBSSxZQUFZO0FBQ2hCLE1BQUksVUFBVTtBQUNkLE1BQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHLElBQUksTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzlDLE1BQUksT0FBTztBQUNYLE1BQUksVUFBVTtBQUNkLE1BQUksT0FBTyxJQUFJLE1BQU0sSUFBSSxDQUFDO0FBQzFCLE1BQUksT0FBTyxJQUFJLE1BQU0sSUFBSSxDQUFDO0FBQzFCLE1BQUksT0FBTyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQzFCLE1BQUksT0FBTyxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQzFCLE1BQUksT0FBTztBQUVYLE1BQUksS0FBSztBQUNULE1BQUksVUFBVSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQzFCLFFBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxDQUFDLElBQUk7QUFDL0IsTUFBSSxNQUFNLE9BQU8sS0FBSztBQUV0QixRQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksQ0FBRyxJQUFJLE1BQU07QUFFeEMsVUFBUSxJQUFJO0FBQUEsSUFDVixLQUFLLGVBQWU7QUFFbEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFVBQUksaUJBQWlCLEtBQUssR0FBRyxJQUFJLEdBQUc7QUFDcEMsVUFBSSxPQUFPO0FBQ1gsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFHWCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxJQUFJLENBQUM7QUFDaEIsVUFBSSxpQkFBaUIsSUFBSSxLQUFLLElBQUksRUFBRTtBQUNwQyxVQUFJLE9BQU87QUFDWCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUdYLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLFFBQVEsS0FBSyxJQUFJLElBQUksSUFBSSxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDakQsVUFBSSxLQUFLO0FBQ1Q7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGdCQUFnQjtBQUVuQixZQUFNLE1BQU07QUFBQSxRQUNWLENBQUMsS0FBSyxJQUFJLE1BQU0sSUFBSSxFQUFFO0FBQUEsUUFDdEIsQ0FBQyxLQUFLLElBQUksTUFBTSxJQUFJLEVBQUU7QUFBQSxRQUN0QixDQUFDLElBQUksR0FBRyxNQUFNLElBQUksRUFBRTtBQUFBLFFBQ3BCLENBQUMsSUFBSSxLQUFLLE1BQU0sSUFBSSxDQUFDO0FBQUEsUUFDckIsQ0FBQyxJQUFJLEtBQUssTUFBTSxJQUFJLENBQUM7QUFBQSxRQUNyQixDQUFDLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQztBQUFBLFFBQ25CLENBQUMsSUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDO0FBQUEsTUFDckI7QUFDQSxlQUFTLElBQUksR0FBRyxJQUFJLElBQUksUUFBUSxLQUFLO0FBQ25DLGNBQU0sQ0FBQyxHQUFHLEdBQUcsS0FBSyxJQUFJLEVBQUUsSUFBSSxJQUFJLENBQUM7QUFDakMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxVQUFVLEdBQUcsQ0FBQztBQUNsQixZQUFJLE9BQU8sR0FBRztBQUNkLFlBQUksWUFBWSxJQUFJLE1BQU0sSUFBSSxZQUFZO0FBQzFDLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEdBQUcsR0FBRyxLQUFLLEtBQUssSUFBSSxJQUFJLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDdkUsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUNBO0FBQUEsSUFDRjtBQUFBLElBRUEsS0FBSyxtQkFBbUI7QUFFdEIsVUFBSSxVQUFVO0FBQ2QsWUFBTSxXQUFXLENBQUMsSUFBWSxJQUFZLElBQVksSUFBWSxPQUFlO0FBQy9FLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTztBQUNYLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVksS0FBSztBQUNyQixZQUFJLE9BQU87QUFBQSxNQUNiO0FBQ0EsZUFBUyxLQUFLLElBQUksSUFBSSxLQUFLLEVBQUU7QUFDN0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEVBQUU7QUFDMUIsZUFBUyxHQUFHLElBQUksS0FBSyxLQUFLLEVBQUU7QUFHNUIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixZQUFNLFFBQVE7QUFBQSxRQUNaLENBQUMsS0FBSyxJQUFJLElBQUk7QUFBQSxRQUNkLENBQUMsS0FBSyxJQUFJLElBQUk7QUFBQSxRQUNkLENBQUMsSUFBSSxLQUFLLElBQUk7QUFBQSxRQUNkLENBQUMsSUFBSSxLQUFLLElBQUk7QUFBQSxRQUNkLENBQUMsSUFBSSxJQUFJLEdBQUc7QUFBQSxRQUNaLENBQUMsS0FBSyxLQUFLLElBQUk7QUFBQSxNQUNqQjtBQUNBLGlCQUFXLENBQUMsSUFBSSxJQUFJLENBQUMsS0FBSyxPQUFPO0FBQy9CLFlBQUksS0FBSztBQUNULFlBQUksVUFBVSxJQUFJLEVBQUU7QUFDcEIsWUFBSSxPQUFPLElBQUksS0FBSyxLQUFLLENBQUM7QUFDMUIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxPQUFPLElBQUksQ0FBQztBQUNoQixZQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUNBO0FBQUEsSUFDRjtBQUFBLElBRUEsS0FBSyxtQkFBbUI7QUFFdEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxXQUFXO0FBQ2YsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFVBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsVUFBSSxPQUFPLEtBQUssRUFBRTtBQUNsQixVQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ25CLFVBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsVUFBSSxPQUFPLElBQUksR0FBRztBQUNsQixVQUFJLE9BQU87QUFFWCxVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksT0FBTztBQUdYLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLEtBQUssT0FBUSxJQUFJLEtBQUssSUFBSSxNQUFNO0FBQ3RDLGNBQU0sS0FBSyxNQUFNLEtBQUssTUFBTTtBQUM1QixZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNuQyxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0E7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGlCQUFpQjtBQUVwQixlQUFTLElBQUksSUFBSSxLQUFLLEdBQUcsS0FBSztBQUM1QixjQUFNLEtBQUssSUFBSTtBQUNmLGNBQU0sS0FBSyxDQUFDLElBQUksS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLENBQUMsSUFBSTtBQUMzQyxZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVUsSUFBSSxFQUFFO0FBQ3BCLFlBQUksT0FBTyxLQUFLO0FBQ2hCLFlBQUksS0FBSyxJQUFJLENBQUMsSUFBSSxNQUFNLEdBQUc7QUFDekIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksY0FBYztBQUNsQixjQUFJLFlBQVk7QUFDaEIsY0FBSSxVQUFVO0FBQ2QsY0FBSSxVQUFVLElBQUksSUFBSSxJQUFJLElBQUksQ0FBQztBQUMvQixjQUFJLEtBQUs7QUFDVCxjQUFJLE9BQU87QUFBQSxRQUNiLE9BQU87QUFDTCxjQUFJLGNBQWM7QUFDbEIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLGNBQUksV0FBVyxJQUFJLElBQUksSUFBSSxFQUFFO0FBQzdCLGNBQUksWUFBWSxDQUFDLENBQUM7QUFBQSxRQUNwQjtBQUNBLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFDQTtBQUFBLElBQ0Y7QUFBQSxJQUVBLEtBQUssaUJBQWlCO0FBRXBCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLEdBQUcsRUFBRTtBQUNoQixVQUFJLE9BQU8sR0FBRyxDQUFDO0FBQ2YsVUFBSSxPQUFPO0FBRVgsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2hDLFVBQUksS0FBSztBQUVULGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sTUFBTSxDQUFDLEtBQUssS0FBSyxPQUFRLElBQUksS0FBTSxLQUFLLEtBQUs7QUFDbkQsY0FBTSxLQUFLLEtBQUssSUFBSSxHQUFHO0FBQ3ZCLGNBQU0sS0FBSyxLQUFLLElBQUksR0FBRztBQUV2QixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzdDLFlBQUksS0FBSztBQUVULGlCQUFTLElBQUksR0FBRyxLQUFLLEdBQUcsS0FBSztBQUMzQixnQkFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLElBQUksSUFBSSxDQUFDLElBQUk7QUFDcEQsY0FBSSxZQUFZLElBQUksTUFBTSxJQUFJLFlBQVk7QUFDMUMsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLEtBQUssTUFBTSxLQUFLLE1BQU0sS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pELGNBQUksS0FBSztBQUFBLFFBQ1g7QUFBQSxNQUNGO0FBQ0E7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGNBQWM7QUFFakIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxPQUFPLEtBQUs7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxRQUFRLEdBQUcsR0FBRyxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzNDLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sS0FBSyxNQUFNLElBQUk7QUFDckIsY0FBTSxLQUFLLEtBQUssSUFBSSxJQUFJLE1BQU0sQ0FBQyxJQUFJO0FBQ25DLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWM7QUFDbEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksVUFBVTtBQUNkLFlBQUksUUFBUSxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUM3QyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU87QUFBQSxNQUNiO0FBQ0EsVUFBSSxRQUFRO0FBQ1o7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGlCQUFpQjtBQUVwQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEtBQUssSUFBSSxLQUFLLEVBQUU7QUFDN0IsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxLQUFLLEVBQUU7QUFDbEIsVUFBSSxpQkFBaUIsS0FBSyxLQUFLLEdBQUcsR0FBRztBQUNyQyxVQUFJLGlCQUFpQixJQUFJLEtBQUssSUFBSSxFQUFFO0FBQ3BDLFVBQUksVUFBVTtBQUNkLFVBQUksS0FBSztBQUVULFlBQU0sT0FBTyxDQUFDLEtBQUssSUFBSSxHQUFHLEVBQUU7QUFDNUIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLEtBQUssS0FBSyxDQUFDO0FBQ2pCLGNBQU0sS0FBSyxPQUFPLE1BQU0sS0FBSyxNQUFNLElBQUksSUFBSSxLQUFLLEtBQUssSUFBSSxJQUFJLElBQUksQ0FBQyxJQUFJO0FBQ3RFLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxLQUFLLE1BQU0sR0FBRztBQUN6QixZQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFlBQUksT0FBTztBQUVYLFlBQUksWUFBWTtBQUNoQixZQUFJLFVBQVU7QUFDZCxZQUFJLFFBQVEsSUFBSSxLQUFLLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUMvQyxZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0E7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLG1CQUFtQjtBQUV0QixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxHQUFHLEVBQUU7QUFDaEIsVUFBSSxPQUFPLEdBQUcsQ0FBQztBQUNmLFVBQUksT0FBTztBQUVYLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2xDLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUdYLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksR0FBRyxHQUFHLElBQUksS0FBSyxJQUFJLENBQUM7QUFDNUIsVUFBSSxLQUFLO0FBR1QsVUFBSSxZQUFZO0FBQ2hCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxJQUFJLEtBQU0sSUFBSSxLQUFNO0FBQzFCLGNBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSTtBQUNuQyxjQUFNLEtBQUssTUFBTSxLQUFLLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSTtBQUN6QyxZQUFJLEtBQUssSUFBSTtBQUNYLGNBQUksVUFBVTtBQUNkLGNBQUksSUFBSSxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ25DLGNBQUksS0FBSztBQUFBLFFBQ1g7QUFBQSxNQUNGO0FBQ0E7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGlCQUFpQjtBQUVwQixZQUFNLFVBQVUsQ0FBQyxHQUFXLEdBQVcsR0FBVyxRQUFnQjtBQUNoRSxZQUFJLEtBQUs7QUFDVCxZQUFJLFVBQVUsR0FBRyxDQUFDO0FBQ2xCLFlBQUksT0FBTyxHQUFHO0FBQ2QsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLEdBQUcsR0FBRyxHQUFHLElBQUksTUFBTSxHQUFHLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDaEQsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBRVgsY0FBTSxXQUFXLE9BQU8sUUFBUTtBQUNoQyxZQUFJLFlBQVk7QUFDaEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxRQUFRLElBQUksTUFBTSxDQUFDLElBQUksTUFBTSxJQUFJLFVBQVUsSUFBSSxXQUFXLEtBQUssS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3RGLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUNYLFlBQUksUUFBUTtBQUFBLE1BQ2Q7QUFDQSxjQUFRLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDekIsY0FBUSxJQUFJLEtBQUssSUFBSSxHQUFHO0FBQ3hCO0FBQUEsSUFDRjtBQUFBLElBRUEsS0FBSyxtQkFBbUI7QUFFdEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxFQUFFO0FBQ2xCLFVBQUksT0FBTyxHQUFHLEVBQUU7QUFDaEIsVUFBSSxPQUFPO0FBR1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLElBQUksS0FBSyxLQUFLLFFBQVEsS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2pELFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbkMsVUFBSSxPQUFPO0FBQ1g7QUFBQSxJQUNGO0FBQUEsSUFFQSxLQUFLLGFBQWE7QUFFaEIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxDQUFDO0FBQ2pCLFVBQUksT0FBTyxLQUFLLENBQUM7QUFDakIsVUFBSSxPQUFPLElBQUksRUFBRTtBQUNqQixVQUFJLE9BQU8sSUFBSSxDQUFDO0FBQ2hCLFVBQUksT0FBTztBQUVYLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2hDLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUdYLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLElBQUssSUFBSSxLQUFNLEtBQUssS0FBSyxJQUFJLElBQUk7QUFDdkMsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLEtBQUssSUFBSSxDQUFDLElBQUksSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzdELFlBQUksS0FBSztBQUFBLE1BQ1g7QUFDQTtBQUFBLElBQ0Y7QUFBQSxJQUVBLEtBQUssNEJBQTRCO0FBRS9CLFVBQUksWUFBWTtBQUNoQixVQUFJLGNBQWM7QUFDbEIsVUFBSSxZQUFZO0FBQ2hCLFlBQU0sU0FBUztBQUNmLGVBQVMsSUFBSSxHQUFHLElBQUksUUFBUSxLQUFLO0FBQy9CLGNBQU0sSUFBSyxJQUFJLFNBQVUsS0FBSyxLQUFLLElBQUksSUFBSTtBQUMzQyxZQUFJLEtBQUs7QUFDVCxZQUFJLE9BQU8sQ0FBQztBQUNaLFlBQUksVUFBVTtBQUNkLFlBQUksVUFBVSxJQUFJLE1BQU0sSUFBSSxHQUFHLENBQUM7QUFDaEMsWUFBSSxLQUFLO0FBQ1QsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUNBLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxHQUFHLEdBQUcsSUFBSSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ2hDLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUNYO0FBQUEsSUFDRjtBQUFBLElBRUEsS0FBSyxZQUFZO0FBRWYsVUFBSSxZQUFZO0FBQ2hCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLFFBQVEsS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzlDLFVBQUksS0FBSztBQUNULFVBQUksT0FBTztBQUVYLFVBQUksWUFBWTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sSUFBSSxLQUFLLE1BQU0sSUFBSSxPQUFPLEVBQUUsSUFBSTtBQUN0QyxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksS0FBSyxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUssR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNqRixZQUFJLEtBQUs7QUFBQSxNQUNYO0FBQ0E7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQUksUUFBUTtBQUNkOzs7QUM5Yk8sSUFBTSxZQUFOLE1BQWdCO0FBQUEsRUFDYjtBQUFBLEVBQ0E7QUFBQSxFQUNBLGFBQWtDO0FBQUEsRUFDbEMsb0JBQThDO0FBQUEsRUFDOUMsbUJBQXdDO0FBQUEsRUFDeEMsa0JBQTBFLENBQUM7QUFBQSxFQUMzRSxXQUFXO0FBQUEsRUFDWCxZQUF5QztBQUFBLEVBQ3pDLGFBQWE7QUFBQSxFQUNiLGFBQWE7QUFBQSxFQUNiLGVBQWU7QUFBQSxFQUNmLGtCQUF1QztBQUFBO0FBQUEsRUFHdkMsYUFBaUM7QUFBQSxFQUNqQyxlQUFtQztBQUFBLEVBQ25DLGFBQWlDO0FBQUEsRUFDakMsaUJBQXFDO0FBQUEsRUFDckMsZUFBbUM7QUFBQSxFQUNuQyxhQUFpQztBQUFBLEVBQ2pDLGNBQWtDO0FBQUEsRUFDbEMsZUFBbUM7QUFBQSxFQUNuQyxpQkFBcUM7QUFBQSxFQUNyQyxhQUFpQztBQUFBLEVBRXpDLFlBQVksTUFBbUIsV0FBNkI7QUFDMUQsU0FBSyxPQUFPO0FBQ1osU0FBSyxLQUFLO0FBQUEsRUFDWjtBQUFBLEVBRU8sVUFBVSxLQUFhLE9BQW9DLFFBQVEsV0FBVyxLQUFXO0FBQzlGLFNBQUssV0FBVztBQUNoQixTQUFLLFlBQVk7QUFDakIsU0FBSyxhQUFhO0FBQUEsRUFDcEI7QUFBQSxFQUVPLGVBQWUsSUFBd0I7QUFDNUMsU0FBSyxrQkFBa0I7QUFBQSxFQUN6QjtBQUFBLEVBRU8sS0FDTCxPQUNBLGFBQ0EsZ0JBQ0EsWUFDQSxhQUNBLFNBQ0EsSUFDQSxVQUNNO0FBQ04sUUFBSSxLQUFLLGFBQWEsR0FBRztBQUN2QixXQUFLLGFBQWEsS0FBSyxJQUFJLEdBQUcsS0FBSyxhQUFhLEVBQUU7QUFBQSxJQUNwRDtBQUVBLFVBQU0sV0FBVyxHQUFHLE1BQU0sTUFBTSxJQUFJLE1BQU0sY0FBYyxLQUFLLGFBQWEsRUFBRSxJQUFJLGlCQUFpQixlQUFlLE1BQU0sTUFBTSxlQUFlLGdCQUFnQixFQUFFO0FBRTdKLFFBQUksYUFBYSxLQUFLLGdCQUFnQixNQUFNLFdBQVcsS0FBSyxZQUFZO0FBQ3RFLFdBQUssZUFBZTtBQUNwQixXQUFLLGFBQWEsTUFBTTtBQUN4QixXQUFLLGdCQUFnQixPQUFPLGFBQWEsZ0JBQWdCLE9BQU87QUFBQSxJQUNsRTtBQUdBLFFBQUksTUFBTSxXQUFXLFdBQVc7QUFDOUIsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxXQUFXLGNBQ2QsTUFBTSxVQUFVLElBQ1osMEJBQ0EsTUFBTSxVQUFVLElBQ2QsMkJBQ0E7QUFBQSxNQUNWO0FBQ0EsVUFBSSxLQUFLLGNBQWM7QUFDckIsYUFBSyxhQUFhLGNBQWMsV0FBVyxNQUFNLFlBQVksSUFBSSxNQUFNLFlBQVk7QUFDbkYsYUFBSyxhQUFhLFVBQVUsT0FBTyxRQUFRLE1BQU0sZ0JBQWdCLE1BQU0sWUFBWTtBQUFBLE1BQ3JGO0FBQ0EsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxXQUFXLGNBQWMsVUFBVSxNQUFNLFdBQVcsSUFBSSxNQUFNLGNBQWM7QUFDakYsYUFBSyxXQUFXLFVBQVUsT0FBTyxRQUFRLE1BQU0sZUFBZSxNQUFNLGNBQWM7QUFBQSxNQUNwRjtBQUNBLFVBQUksS0FBSyxnQkFBZ0I7QUFDdkIsWUFBSSxNQUFNLFVBQVUsR0FBRztBQUNyQixlQUFLLGVBQWUsWUFDbEI7QUFBQSxRQUNKLFdBQVcsTUFBTSxVQUFVLEdBQUc7QUFDNUIsZUFBSyxlQUFlLFlBQ2xCO0FBQUEsUUFDSixPQUFPO0FBQ0wsZUFBSyxlQUFlLFlBQ2xCO0FBQUEsUUFDSjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssY0FBYztBQUNyQixhQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVEsTUFBTSxVQUFVO0FBQzNELGFBQUssYUFBYSxjQUFjLE1BQU0sYUFDbEMseUJBQXlCLEtBQUssS0FBSyxNQUFNLGFBQWEsQ0FBQyxzQ0FDdkQsNEJBQTRCLEtBQUssS0FBSyxNQUFNLGFBQWEsQ0FBQztBQUFBLE1BQ2hFO0FBQ0EsVUFBSSxLQUFLLFlBQVk7QUFDbkIsYUFBSyxXQUFXLFVBQVUsT0FBTyxVQUFVLE1BQU0sVUFBVTtBQUFBLE1BQzdEO0FBQ0EsVUFBSSxLQUFLLGdCQUFnQjtBQUN2QixhQUFLLGVBQWUsVUFBVSxPQUFPLFVBQVUsUUFBUSxZQUFZLFdBQVcsQ0FBQztBQUFBLE1BQ2pGO0FBQ0EsVUFBSSxLQUFLLGFBQWE7QUFDcEIsWUFBSSxjQUFjLENBQUMsa0JBQWtCLENBQUMsTUFBTSxhQUFhO0FBQ3ZELGVBQUssWUFBWSxNQUFNLFVBQVU7QUFDakMsZUFBSyxZQUFZLGNBQWMsV0FBVztBQUMxQyxlQUFLLFlBQVksVUFBVSxPQUFPLGVBQWUsV0FBVyxVQUFVO0FBQUEsUUFDeEUsT0FBTztBQUNMLGVBQUssWUFBWSxNQUFNLFVBQVU7QUFBQSxRQUNuQztBQUFBLE1BQ0Y7QUFDQSxVQUFJLEtBQUssY0FBYztBQUNyQixhQUFLLGFBQWEsY0FBYztBQUFBLE1BQ2xDO0FBQ0EsVUFBSSxLQUFLLFlBQVk7QUFDbkIsWUFBSSxLQUFLLGFBQWEsS0FBSyxLQUFLLFVBQVU7QUFDeEMsZUFBSyxXQUFXLE1BQU0sVUFBVTtBQUNoQyxlQUFLLFdBQVcsY0FBYyxLQUFLO0FBQ25DLGVBQUssV0FBVyxZQUFZLGdCQUFnQixLQUFLLFNBQVM7QUFBQSxRQUM1RCxPQUFPO0FBQ0wsZUFBSyxXQUFXLE1BQU0sVUFBVTtBQUFBLFFBQ2xDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFHQSxRQUFJLEtBQUsscUJBQXFCLEtBQUssa0JBQWtCO0FBQ25ELFlBQU0sTUFBTSxLQUFLLGtCQUFrQixXQUFXLElBQUk7QUFDbEQsVUFBSSxLQUFLO0FBQ1A7QUFBQSxVQUNFO0FBQUEsVUFDQSxLQUFLO0FBQUEsVUFDTCxLQUFLLGtCQUFrQjtBQUFBLFVBQ3ZCLEtBQUssa0JBQWtCO0FBQUEsVUFDdkI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQSxlQUFXLFFBQVEsS0FBSyxpQkFBaUI7QUFDdkMsWUFBTSxNQUFNLEtBQUssT0FBTyxXQUFXLElBQUk7QUFDdkMsVUFBSSxLQUFLO0FBQ1AsNEJBQW9CLEtBQUssS0FBSyxJQUFJLEtBQUssT0FBTyxPQUFPLEtBQUssT0FBTyxRQUFRLFFBQVE7QUFBQSxNQUNuRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFFUSxnQkFDTixPQUNBLGFBQ0EsZ0JBQ0EsU0FDTTtBQUNOLFNBQUssS0FBSyxZQUFZO0FBQ3RCLFNBQUssb0JBQW9CO0FBQ3pCLFNBQUssbUJBQW1CO0FBQ3hCLFNBQUssa0JBQWtCLENBQUM7QUFDeEIsU0FBSyxhQUFhO0FBQ2xCLFNBQUssZUFBZTtBQUNwQixTQUFLLGFBQWE7QUFDbEIsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxlQUFlO0FBQ3BCLFNBQUssYUFBYTtBQUNsQixTQUFLLGNBQWM7QUFDbkIsU0FBSyxlQUFlO0FBQ3BCLFNBQUssaUJBQWlCO0FBQ3RCLFNBQUssYUFBYTtBQUVsQixRQUFJLE1BQU0sV0FBVyxTQUFTO0FBQzVCLFlBQU0sT0FBTyxTQUFTLGNBQWMsS0FBSztBQUN6QyxXQUFLLFlBQVk7QUFDakIsV0FBSyxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQWtCakIsV0FBSyxLQUFLLFlBQVksSUFBSTtBQUMxQixXQUFLLGNBQWMsWUFBWSxHQUFHLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUNqRSxVQUFFLGdCQUFnQjtBQUNsQixhQUFLLEdBQUcsUUFBUTtBQUFBLE1BQ2xCLENBQUM7QUFDRDtBQUFBLElBQ0Y7QUFFQSxRQUFJLE1BQU0sV0FBVyxZQUFZO0FBQy9CLFlBQU0sT0FBTyxLQUFLLE1BQU0sTUFBTSxpQkFBaUIsRUFBRTtBQUNqRCxZQUFNLE9BQU8sS0FBSyxNQUFNLE1BQU0saUJBQWlCLEVBQUU7QUFDakQsWUFBTSxVQUFVLEdBQUcsSUFBSSxJQUFJLEtBQUssU0FBUyxFQUFFLFNBQVMsR0FBRyxHQUFHLENBQUM7QUFDM0QsWUFBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLFdBQUssWUFBWTtBQUNqQixXQUFLLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLHFEQVE4QixNQUFNLEtBQUs7QUFBQSxxREFDWCxZQUFZLElBQUksSUFBSSxjQUFjLE1BQU07QUFBQSxxREFDeEMsT0FBTztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBS3RELFdBQUssS0FBSyxZQUFZLElBQUk7QUFDMUIsV0FBSyxjQUFjLGNBQWMsR0FBRyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDbkUsVUFBRSxnQkFBZ0I7QUFDbEIsYUFBSyxHQUFHLFVBQVU7QUFBQSxNQUNwQixDQUFDO0FBQ0Q7QUFBQSxJQUNGO0FBR0EsVUFBTSxNQUFNLFNBQVMsY0FBYyxLQUFLO0FBQ3hDLFFBQUksWUFBWTtBQUNoQixRQUFJLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsZ0RBZTRCLFVBQVUsY0FBYyxVQUFVO0FBQUE7QUFBQTtBQUc5RSxTQUFLLEtBQUssWUFBWSxHQUFHO0FBRXpCLFNBQUssYUFBYSxJQUFJLGNBQWMsWUFBWTtBQUNoRCxTQUFLLGVBQWUsSUFBSSxjQUFjLGNBQWM7QUFDcEQsU0FBSyxhQUFhLElBQUksY0FBYyxhQUFhO0FBQ2pELFNBQUssaUJBQWlCLElBQUksY0FBYyxVQUFVO0FBQ2xELFNBQUssZUFBZSxJQUFJLGNBQWMsY0FBYztBQUNwRCxTQUFLLGFBQWEsSUFBSSxjQUFjLFdBQVc7QUFFL0MsUUFBSSxjQUFjLFdBQVcsR0FBRyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDL0QsUUFBRSxnQkFBZ0I7QUFDbEIsV0FBSyxHQUFHLGFBQWE7QUFBQSxJQUN2QixDQUFDO0FBQ0QsUUFBSSxjQUFjLGNBQWMsR0FBRyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDbEUsUUFBRSxnQkFBZ0I7QUFDbEIsV0FBSyxHQUFHLGdCQUFnQjtBQUFBLElBQzFCLENBQUM7QUFDRCxVQUFNLFVBQVUsSUFBSSxjQUFjLFdBQVc7QUFDN0MsYUFBUyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDeEMsUUFBRSxnQkFBZ0I7QUFDbEIsWUFBTSxJQUFJLEtBQUssR0FBRyxhQUFhO0FBQy9CLFVBQUksUUFBUyxTQUFRLGNBQWMsSUFBSSxjQUFjO0FBQUEsSUFDdkQsQ0FBQztBQUVELFVBQU0sUUFBUSxTQUFTLGNBQWMsS0FBSztBQUMxQyxVQUFNLFlBQVk7QUFDbEIsVUFBTSxNQUFNLFVBQVU7QUFDdEIsU0FBSyxLQUFLLFlBQVksS0FBSztBQUMzQixTQUFLLGFBQWE7QUFFbEIsVUFBTSxZQUFZLFNBQVMsY0FBYyxLQUFLO0FBQzlDLGNBQVUsWUFBWTtBQUN0QixTQUFLLEtBQUssWUFBWSxTQUFTO0FBQy9CLFNBQUssaUJBQWlCO0FBRXRCLFVBQU0sU0FBUyxTQUFTLGNBQWMsS0FBSztBQUMzQyxXQUFPLFlBQVk7QUFDbkIsV0FBTyxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBSW5CLFNBQUssS0FBSyxZQUFZLE1BQU07QUFDNUIsU0FBSyxjQUFjLE9BQU8sY0FBYyxhQUFhO0FBQ3JELFNBQUssZUFBZSxPQUFPLGNBQWMsY0FBYztBQUN2RCxTQUFLLGFBQWEsaUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQ2pELFFBQUUsZ0JBQWdCO0FBQ2xCLFdBQUssR0FBRyxXQUFXO0FBQUEsSUFDckIsQ0FBQztBQUdELFFBQUksZ0JBQWdCO0FBQ2xCLFlBQU0sTUFBTSxlQUFlO0FBQzNCLFlBQU0sSUFBSSxJQUFJLFVBQVUsZUFBZSxnQkFBZ0IsSUFBSSxVQUFVLE1BQU07QUFDM0UsWUFBTSxVQUFVLHNCQUFzQixLQUFLLGVBQWUsb0JBQW9CLGVBQWUsZ0JBQWdCLENBQUM7QUFFOUcsWUFBTSxRQUFRLFNBQVMsY0FBYyxLQUFLO0FBQzFDLFlBQU0sWUFBWTtBQUNsQixZQUFNLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxxQ0FPYSxJQUFJLFNBQVMsWUFBWSw0QkFBNEIseUJBQXlCO0FBQUEsd0NBQzNFLEVBQUUsTUFBTTtBQUFBLCtEQUNlLElBQUksU0FBUztBQUFBO0FBQUEsZ0JBRTVELFFBQ0M7QUFBQSxRQUNDLENBQUMsTUFDQyw2Q0FBNkMsQ0FBQyxLQUFLLENBQUM7QUFBQSxNQUN4RCxFQUNDLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFRbkIsV0FBSyxLQUFLLFlBQVksS0FBSztBQUUzQixXQUFLLG9CQUFvQixNQUFNLGNBQWMsZUFBZTtBQUM1RCxXQUFLLG1CQUFtQixJQUFJO0FBRTVCLFlBQU0saUJBQWlCLGtCQUFrQixFQUFFLFFBQVEsQ0FBQyxRQUFRO0FBQzFELFlBQUksaUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQ25DLFlBQUUsZ0JBQWdCO0FBQ2xCLGdCQUFNLE1BQU8sSUFBb0IsUUFBUSxPQUFPO0FBQ2hELGVBQUssR0FBRyxtQkFBbUIsR0FBRztBQUFBLFFBQ2hDLENBQUM7QUFBQSxNQUNILENBQUM7QUFDRCxZQUFNLGNBQWMsZ0JBQWdCLEdBQUcsaUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQ3RFLFVBQUUsZ0JBQWdCO0FBQ2xCLGFBQUssR0FBRyxrQkFBa0I7QUFBQSxNQUM1QixDQUFDO0FBQ0Q7QUFBQSxJQUNGO0FBR0EsUUFBSSxNQUFNLGFBQWE7QUFDckIsWUFBTSxXQUFXLGNBQWMsT0FBTyxDQUFDLE1BQU0sRUFBRSxTQUFTLEtBQUssVUFBVTtBQUN2RSxZQUFNLFFBQVEsU0FBUyxjQUFjLEtBQUs7QUFDMUMsWUFBTSxZQUFZO0FBQ2xCLFlBQU0sWUFBWTtBQUFBO0FBQUE7QUFBQSxvRUFHNEMsWUFBWSxJQUFJLElBQUksY0FBYyxNQUFNO0FBQUE7QUFBQSwyQ0FFakUsS0FBSyxlQUFlLFlBQVksV0FBVyxFQUFFO0FBQUEsMkNBQzdDLEtBQUssZUFBZSxVQUFVLFdBQVcsRUFBRTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQU9oRixXQUFLLEtBQUssWUFBWSxLQUFLO0FBRTNCLFlBQU0sT0FBTyxNQUFNLGNBQWMsZUFBZTtBQUNoRCxpQkFBVyxPQUFPLFVBQVU7QUFDMUIsY0FBTSxhQUFhLFlBQVksSUFBSSxJQUFJLEVBQUU7QUFDekMsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWSxnQkFBZ0IsYUFBYSxhQUFhLEVBQUUsSUFBSSxLQUFLLG9CQUFvQixJQUFJLEtBQUssWUFBWSxFQUFFO0FBQ2pILGFBQUssWUFBWTtBQUFBLHNDQUNhLGFBQWEsS0FBSyxRQUFRO0FBQUE7QUFBQTtBQUFBLHNDQUcxQixhQUFhLElBQUksT0FBTyxrQkFBa0I7QUFBQSxzQ0FDMUMsYUFBYSxJQUFJLFVBQVUsSUFBSSxlQUFlLDBDQUEwQyxvQ0FBb0M7QUFBQTtBQUUxSixjQUFNLFNBQVMsS0FBSyxjQUFjLFFBQVE7QUFDMUMsYUFBSyxnQkFBZ0IsS0FBSyxFQUFFLFFBQVEsSUFBSSxJQUFJLEdBQUcsQ0FBQztBQUNoRCxhQUFLLFlBQVksSUFBSTtBQUFBLE1BQ3ZCO0FBRUEsWUFBTSxpQkFBaUIsY0FBYyxFQUFFLFFBQVEsQ0FBQyxXQUFXO0FBQ3pELGVBQU8saUJBQWlCLFNBQVMsQ0FBQyxNQUFNO0FBQ3RDLFlBQUUsZ0JBQWdCO0FBQ2xCLGVBQUssYUFBYyxPQUF1QixRQUFRLFFBQVEsVUFBVSxVQUFVO0FBQzlFLGVBQUssZUFBZTtBQUNwQixlQUFLLGdCQUFnQixPQUFPLGFBQWEsZ0JBQWdCLE9BQU87QUFBQSxRQUNsRSxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQ0QsWUFBTSxjQUFjLGdCQUFnQixHQUFHLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUN0RSxVQUFFLGdCQUFnQjtBQUNsQixhQUFLLEdBQUcsZUFBZTtBQUFBLE1BQ3pCLENBQUM7QUFBQSxJQUNIO0FBQUEsRUFDRjtBQUNGOzs7QUNoYUEsWUFBWSxXQUFXO0FBQ3ZCLFNBQVMscUJBQXFCO0FBRXZCLElBQU0sY0FBYyxFQUFFLEdBQUcsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLLFFBQVEsSUFBSTtBQUN4RCxJQUFNLGdCQUFnQixFQUFFLEdBQUcsT0FBTyxHQUFHLEdBQUs7QUFDMUMsSUFBTSxjQUFjO0FBR3BCLElBQU0sbUJBQW9FO0FBQUEsRUFDL0UsQ0FBQyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUc7QUFBQSxFQUN0QixDQUFDLElBQUksSUFBSSxLQUFLLElBQUksR0FBRztBQUFBLEVBQ3JCLENBQUMsS0FBSyxJQUFJLEtBQUssSUFBSSxFQUFFO0FBQUEsRUFDckIsQ0FBQyxJQUFJLElBQUksR0FBSyxJQUFJLEVBQUU7QUFBQSxFQUNwQixDQUFDLEtBQUssS0FBSyxNQUFNLElBQUksRUFBRTtBQUFBLEVBQ3ZCLENBQUMsSUFBSSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQUEsRUFDdEIsQ0FBQyxLQUFLLEtBQUssSUFBSSxJQUFJLENBQUM7QUFBQSxFQUNwQixDQUFDLEdBQUcsS0FBSyxJQUFJLElBQUksRUFBRTtBQUFBLEVBQ25CLENBQUMsSUFBSSxLQUFLLElBQUksSUFBSSxDQUFDO0FBQ3JCO0FBRU8sU0FBUyxjQUFjLEdBQW1CO0FBQy9DLFNBQU8sSUFBTSxRQUFTLElBQUk7QUFDNUI7QUFFTyxTQUFTLGlCQUFpQixHQUFXLEdBQW1CO0FBQzdELFFBQU0sU0FBUyxjQUFjLENBQUM7QUFDOUIsUUFBTSxnQkFBZ0IsSUFBSTtBQUUxQixNQUFJLElBQUk7QUFDUixNQUFJLGlCQUFpQixHQUFHO0FBRXRCLFVBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxnQkFBZ0IsRUFBRTtBQUN4QyxRQUFJLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLEdBQUc7QUFBQSxFQUN2QyxPQUFPO0FBRUwsVUFBTSxTQUFTLENBQUM7QUFDaEIsVUFBTSxRQUFRLE9BQU8sSUFBTSxLQUFLLElBQUksQ0FBQyxTQUFTLElBQUk7QUFDbEQsVUFBTSxhQUFtQixnQkFBVSxXQUFXLFFBQVEsSUFBSSxFQUFFO0FBQzVELFVBQU0sYUFBYSxNQUFNLGNBQWMsT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxJQUFJLFNBQVMsTUFBTSxFQUFFLENBQUM7QUFDbEcsUUFBSSxRQUFRO0FBQUEsRUFDZDtBQUdBLFFBQU0sV0FBVyxLQUFLLElBQUksSUFBSSxPQUFPLElBQUksSUFBSSxJQUFJO0FBQ2pELFFBQU0sWUFBWSxLQUFLLElBQUksSUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksSUFBSSxJQUFJO0FBQzVELFFBQU0sV0FBaUIsZ0JBQVUsV0FBVyxlQUFlLE1BQU0sR0FBRztBQUNwRSxPQUFXLGdCQUFVLEtBQUssV0FBVyxVQUFVLFFBQVE7QUFJdkQsTUFBSSxXQUFXO0FBQ2YsUUFBTSxXQUFXLEtBQUssSUFBSSxDQUFDLElBQUk7QUFDL0IsTUFBSSxXQUFXLEdBQUc7QUFDaEIsVUFBTSxRQUFRLElBQVksZ0JBQVUsV0FBVyxHQUFHLEdBQUcsRUFBRTtBQUN2RCxVQUFNLEtBQVcsZ0JBQVUsTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3BELFVBQU0sT0FBYSxnQkFBVSxXQUFXLElBQUksR0FBSyxJQUFJO0FBQ3JELFVBQU0sWUFBWSxJQUFNLE9BQWEsZ0JBQVUsV0FBVyxJQUFJLEtBQU0sQ0FBRztBQUN2RSxlQUFXLE9BQU8sWUFBWTtBQUFBLEVBQ2hDO0FBRUEsTUFBSSxXQUFXO0FBQ2YsTUFBSSxJQUFJLEtBQUs7QUFDWCxVQUFNLFdBQVcsTUFBTTtBQUN2QixVQUFNLEtBQVcsZ0JBQVUsTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3BELFVBQU0sT0FBYSxnQkFBVSxXQUFXLElBQUksR0FBSyxJQUFJO0FBQ3JELFVBQU0sWUFBWSxJQUFNLE9BQWEsZ0JBQVUsV0FBVyxJQUFJLEtBQU0sQ0FBRztBQUN2RSxlQUFXLE9BQU87QUFBQSxFQUNwQjtBQUVBLE1BQUksV0FBVyxLQUFLLFdBQVcsR0FBRztBQUVoQyxVQUFNLFVBQVUsS0FBTyxJQUFNLGFBQWEsSUFBTTtBQUNoRCxVQUFNLGlCQUFpQixJQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksUUFBUSxHQUFHLElBQUksS0FBSyxJQUFJLElBQUksUUFBUSxHQUFHO0FBQ3hGLFNBQUssVUFBVSxNQUFNO0FBQUEsRUFDdkI7QUFHQSxXQUFTLElBQUksR0FBRyxJQUFJLGlCQUFpQixRQUFRLEtBQUs7QUFDaEQsVUFBTSxDQUFDLElBQUksSUFBSSxJQUFJLEVBQUUsRUFBRSxJQUFJLGlCQUFpQixDQUFDO0FBQzdDLFFBQUksS0FBSyxHQUFJO0FBQ2IsVUFBTSxNQUFNLElBQUksTUFBTTtBQUN0QixVQUFNLE1BQU0sSUFBSSxNQUFNO0FBQ3RCLFVBQU0sUUFBUSxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQy9CLFFBQUksUUFBUSxNQUFNO0FBQ2hCLFlBQU0sUUFBUSxJQUFZLGdCQUFVLFdBQVcsT0FBTyxNQUFNLElBQUk7QUFDaEUsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLEVBQ0Y7QUFHQSxRQUFNLEtBQUssSUFBSSxZQUFZO0FBQzNCLFFBQU0sS0FBSyxJQUFJLFlBQVk7QUFDM0IsUUFBTSxVQUFVLEtBQUssTUFBTSxJQUFJLEVBQUU7QUFDakMsTUFBSSxVQUFVLFlBQVksU0FBUyxLQUFLO0FBQ3RDLFVBQU0sUUFBUSxJQUFZLGdCQUFVLFdBQVcsU0FBUyxZQUFZLFNBQVMsS0FBSyxZQUFZLFNBQVMsR0FBRztBQUMxRyxRQUFVLGdCQUFVLEtBQUssR0FBRyxZQUFZLEdBQUcsS0FBSztBQUFBLEVBQ2xEO0FBRUEsU0FBTztBQUNUO0FBRUEsU0FBUyxrQkFBa0IsUUFBNkIsTUFBYyxRQUFnQixTQUFpQztBQUNySCxRQUFNLE1BQU0sT0FBTyxLQUFLLElBQUk7QUFDNUIsTUFBSSxRQUFjO0FBQ2xCLE1BQUksUUFBYztBQUNsQixNQUFJLE9BQU8sSUFBSSxRQUFRLE1BQU07QUFDN0IsTUFBSSxTQUFTO0FBQ1gsUUFBSSxhQUFtQjtBQUFBLEVBQ3pCO0FBQ0EsU0FBTztBQUNUO0FBRU8sSUFBTSxrQkFBTixNQUFzQjtBQUFBLEVBQ1gsUUFBUSxJQUFVLFlBQU07QUFBQSxFQUN4QixjQUE0QixDQUFDO0FBQUEsRUFDdEM7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBSUM7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFFUixZQUFZLE9BQW9CO0FBQzlCLFNBQUssY0FBYztBQUFBLE1BQ2pCLE9BQU8sRUFBRSxPQUFPLEVBQUU7QUFBQSxNQUNsQixPQUFPLEVBQUUsT0FBTyxFQUFFO0FBQUEsSUFDcEI7QUFFQSxVQUFNLFlBQVksSUFBVSxvQkFBYztBQUMxQyxTQUFLLGFBQWE7QUFDbEIsU0FBSyxhQUFhLFNBQVM7QUFDM0IsU0FBSyxpQkFBaUIsU0FBUztBQUMvQixTQUFLLFdBQVcsU0FBUztBQUN6QixTQUFLLGVBQWU7QUFFcEIsVUFBTSxJQUFJLEtBQUssS0FBSztBQUFBLEVBQ3RCO0FBQUEsRUFFUSxlQUFxQjtBQUMzQixVQUFNLFNBQVMsSUFBVSxxQkFBZSxLQUFLLElBQUksRUFBRTtBQUNuRCxVQUFNLFNBQVMsSUFBVSxxQkFBZTtBQUFBLE1BQ3RDLE1BQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLFVBQVUsS0FBSztBQUFBLE1BQ2YsY0FBYztBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFRZCxnQkFBZ0I7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUF3QmxCLENBQUM7QUFDRCxVQUFNLE1BQU0sSUFBVSxXQUFLLFFBQVEsTUFBTTtBQUN6QyxTQUFLLE1BQU0sSUFBSSxHQUFHO0FBQUEsRUFDcEI7QUFBQSxFQUVRLGFBQWEsUUFBbUM7QUFDdEQsVUFBTSxRQUFRO0FBQ2QsVUFBTSxRQUFRO0FBQ2QsVUFBTSxPQUFPO0FBQ2IsVUFBTSxNQUFNLElBQVUsb0JBQWMsT0FBTyxPQUFPLE1BQU0sSUFBSTtBQUM1RCxRQUFJLFFBQVEsQ0FBQyxLQUFLLEtBQUssQ0FBQztBQUV4QixVQUFNLE1BQU0sSUFBSSxXQUFXO0FBQzNCLFVBQU0sU0FBUyxJQUFJLGFBQWEsSUFBSSxRQUFRLENBQUM7QUFFN0MsYUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLE9BQU8sS0FBSztBQUNsQyxZQUFNLElBQUksSUFBSSxLQUFLLENBQUM7QUFDcEIsWUFBTSxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ3BCLFlBQU0sSUFBSSxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLFVBQUksS0FBSyxHQUFHLENBQUM7QUFBQSxJQUNmO0FBQ0EsUUFBSSxxQkFBcUI7QUFFekIsVUFBTSxPQUFPLElBQUksV0FBVztBQUM1QixhQUFTLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxLQUFLO0FBQ2xDLFlBQU0sSUFBSSxJQUFJLEtBQUssQ0FBQztBQUNwQixZQUFNLElBQUksSUFBSSxLQUFLLENBQUM7QUFDcEIsWUFBTSxJQUFJLElBQUksS0FBSyxDQUFDO0FBQ3BCLFlBQU0sS0FBSyxLQUFLLEtBQUssQ0FBQztBQUV0QixZQUFNLFNBQVMsY0FBYyxDQUFDO0FBQzlCLFlBQU0sVUFBVSxJQUFJO0FBRXBCLFVBQUksVUFBZ0IsZ0JBQVUsV0FBVyxTQUFTLE1BQU0sR0FBRztBQUMzRCxVQUFJLFVBQWdCLGdCQUFVLFdBQVcsQ0FBQyxTQUFTLEdBQUssRUFBSTtBQUM1RCxVQUFJLFNBQWUsZ0JBQVUsV0FBVyxPQUFPLElBQUksR0FBSyxJQUFJO0FBQzVELFVBQUksSUFBSSxJQUFLLFVBQVMsS0FBSyxJQUFJLFFBQWMsZ0JBQVUsV0FBVyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBRTlFLFVBQUksUUFBUSxLQUFLLElBQUksR0FBRyxJQUFNLEtBQUssSUFBSSxTQUFTLE9BQU8sQ0FBQztBQUN4RCxZQUFNLFVBQVUsVUFBVSxRQUFRLFVBQVU7QUFDNUMsaUJBQVc7QUFDWCxlQUFTO0FBQ1QsaUJBQVc7QUFHWCxpQkFBVyxJQUFJO0FBQ2YsZUFBUyxJQUFJO0FBQ2IsaUJBQVcsSUFBSTtBQUVmLGFBQU8sSUFBSSxJQUFJLENBQUMsSUFBSTtBQUNwQixhQUFPLElBQUksSUFBSSxDQUFDLElBQUk7QUFDcEIsYUFBTyxJQUFJLElBQUksQ0FBQyxJQUFJO0FBQ3BCLGFBQU8sSUFBSSxJQUFJLENBQUMsSUFBSTtBQUFBLElBQ3RCO0FBQ0EsUUFBSSxhQUFhLFVBQVUsSUFBVSxzQkFBZ0IsUUFBUSxDQUFDLENBQUM7QUFFL0QsVUFBTSxZQUFZLGtCQUFrQixRQUFRLDhCQUE4QixJQUFJLElBQUk7QUFDbEYsVUFBTSxVQUFVLGtCQUFrQixRQUFRLDRCQUE0QixJQUFJLElBQUk7QUFDOUUsVUFBTSxZQUFZLGtCQUFrQixRQUFRLG9DQUFvQyxJQUFJLElBQUk7QUFDeEYsVUFBTSxlQUFlLGtCQUFrQixRQUFRLGlDQUFpQyxJQUFJLElBQUk7QUFFeEYsVUFBTSxNQUFNLElBQVUsMkJBQXFCO0FBQUEsTUFDekMsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLElBQ1AsQ0FBQztBQUVELFFBQUksa0JBQWtCLENBQUMsV0FBVztBQUNoQyxhQUFPLFNBQVMsYUFBYSxFQUFFLE9BQU8sVUFBVTtBQUNoRCxhQUFPLFNBQVMsV0FBVyxFQUFFLE9BQU8sUUFBUTtBQUM1QyxhQUFPLFNBQVMsYUFBYSxFQUFFLE9BQU8sVUFBVTtBQUNoRCxhQUFPLFNBQVMsZ0JBQWdCLEVBQUUsT0FBTyxhQUFhO0FBRXRELGFBQU8sZUFBZSxPQUFPLGFBQzFCO0FBQUEsUUFDQztBQUFBLFFBQ0E7QUFBQTtBQUFBO0FBQUE7QUFBQSxNQUlGLEVBQ0M7QUFBQSxRQUNDO0FBQUEsUUFDQTtBQUFBO0FBQUE7QUFBQSxNQUdGO0FBRUYsYUFBTyxpQkFBaUIsT0FBTyxlQUM1QjtBQUFBLFFBQ0M7QUFBQSxRQUNBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFPRixFQUNDO0FBQUEsUUFDQztBQUFBLFFBQ0E7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFNRjtBQUFBLElBQ0o7QUFFQSxTQUFLLGNBQWMsSUFBVSxXQUFLLEtBQUssR0FBRztBQUMxQyxTQUFLLFlBQVksZ0JBQWdCO0FBQ2pDLFNBQUssTUFBTSxJQUFJLEtBQUssV0FBVztBQUFBLEVBQ2pDO0FBQUEsRUFFUSxpQkFBaUIsUUFBbUM7QUFDMUQsVUFBTSxZQUFZLGtCQUFrQixRQUFRLGlDQUFpQyxHQUFHLElBQUk7QUFDcEYsVUFBTSxZQUFZLGtCQUFrQixRQUFRLHdDQUF3QyxHQUFHLEtBQUs7QUFDNUYsVUFBTSxXQUFXLGtCQUFrQixRQUFRLDJDQUEyQyxHQUFHLEtBQUs7QUFFOUYsVUFBTSxXQUFXLElBQVUsMkJBQXFCO0FBQUEsTUFDOUMsS0FBSztBQUFBLE1BQ0wsV0FBVztBQUFBLE1BQ1gsY0FBYztBQUFBLE1BQ2QsV0FBVztBQUFBLElBQ2IsQ0FBQztBQUVELFVBQU0sZ0JBQWdCLElBQVUsMkJBQXFCO0FBQUEsTUFDbkQsT0FBTyxJQUFVLFlBQU0sU0FBUztBQUFBLE1BQ2hDLFVBQVUsSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNuQyxtQkFBbUI7QUFBQSxNQUNuQixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxjQUFjO0FBQUEsSUFDaEIsQ0FBQztBQUVELFVBQU0sZ0JBQWdCLElBQVUsWUFBTSxTQUFTO0FBQy9DLFVBQU0sYUFBYSxJQUFVLFlBQU0sU0FBUztBQUM1QyxVQUFNLGFBQWEsSUFBVSxZQUFNLFNBQVM7QUFDNUMsVUFBTSxjQUFjLElBQVUsWUFBTSxTQUFTO0FBQzdDLFVBQU0sU0FBUyxJQUFVLFlBQU07QUFFL0IsVUFBTSxpQkFBaUIsQ0FBQyxRQUFnQixTQUF1QztBQUM3RSxZQUFNLE9BQU8sSUFBVSwwQkFBb0IsUUFBUSxDQUFDO0FBQ3BELFlBQU0sS0FBSyxjQUFjLE1BQU0sSUFBSTtBQUNuQyxXQUFLLFFBQVE7QUFDYixZQUFNLEtBQUssR0FBRyxXQUFXO0FBQ3pCLFlBQU0sU0FBUyxJQUFJLGFBQWEsR0FBRyxRQUFRLENBQUM7QUFDNUMsZUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLE9BQU8sS0FBSztBQUNqQyxjQUFNLEtBQUssR0FBRyxLQUFLLENBQUM7QUFDcEIsY0FBTSxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQ3BCLGNBQU0sS0FBSyxHQUFHLEtBQUssQ0FBQztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssTUFBTSxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssTUFBTSxJQUFJO0FBQ25FLGNBQU0sT0FBTyxJQUFNLFNBQVM7QUFDNUIsV0FBRyxPQUFPLEdBQUcsS0FBSyxNQUFNLEtBQUssTUFBTSxLQUFLLElBQUk7QUFDNUMsY0FBTSxPQUFhLGdCQUFVLE9BQU8sS0FBSyxLQUFLLElBQUksTUFBTSxNQUFNLElBQUksS0FBTyxLQUFLLEdBQUcsQ0FBQztBQUNsRixjQUFNLElBQVUsZ0JBQVUsTUFBTSxPQUFPLE9BQU8sU0FBUyxNQUFPLE1BQU0sR0FBRyxDQUFDO0FBQ3hFLFlBQUksSUFBSSxNQUFNO0FBQ1osaUJBQU8sS0FBSyxhQUFhLEVBQUUsS0FBSyxZQUFZLElBQUksSUFBSTtBQUFBLFFBQ3RELFdBQVcsSUFBSSxNQUFNO0FBQ25CLGlCQUFPLEtBQUssVUFBVSxFQUFFLEtBQUssYUFBYSxJQUFJLFFBQVEsSUFBSTtBQUFBLFFBQzVELE9BQU87QUFDTCxpQkFBTyxLQUFLLFVBQVUsRUFBRSxLQUFLLGNBQWMsSUFBSSxRQUFRLElBQUk7QUFBQSxRQUM3RDtBQUNBLGVBQU8sSUFBSSxJQUFJLENBQUMsSUFBSSxPQUFPO0FBQzNCLGVBQU8sSUFBSSxJQUFJLENBQUMsSUFBSSxPQUFPO0FBQzNCLGVBQU8sSUFBSSxJQUFJLENBQUMsSUFBSSxPQUFPO0FBQUEsTUFDN0I7QUFDQSxTQUFHLGFBQWEsU0FBUyxJQUFVLHNCQUFnQixRQUFRLENBQUMsQ0FBQztBQUM3RCxTQUFHLHFCQUFxQjtBQUN4QixhQUFPO0FBQUEsSUFDVDtBQUVBLHFCQUFpQixRQUFRLENBQUMsQ0FBQyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRyxRQUFRO0FBQ3RELFlBQU0sSUFBSSxJQUFVLHFCQUFlLEdBQUcsSUFBSSxFQUFFO0FBQzVDLFlBQU0sSUFBSSxFQUFFLFdBQVc7QUFDdkIsZUFBUyxJQUFJLEdBQUcsSUFBSSxFQUFFLE9BQU8sS0FBSztBQUNoQyxjQUFNLEtBQUssRUFBRSxLQUFLLENBQUM7QUFDbkIsY0FBTSxLQUFLLEVBQUUsS0FBSyxDQUFDO0FBQ25CLGNBQU0sS0FBSyxFQUFFLEtBQUssQ0FBQztBQUNuQixjQUFNLFdBQVcsS0FBSyxNQUFNLElBQUksRUFBRTtBQUNsQyxjQUFNLE9BQU8sV0FBVyxPQUFPLEtBQUssV0FBVztBQUMvQyxjQUFNLE9BQU8sV0FBVyxPQUFPLEtBQUssV0FBVztBQUcvQyxZQUFJO0FBQ0osWUFBSSxNQUFNLEdBQUc7QUFDWCxrQkFBUSxLQUFLLEtBQUssS0FBSyxJQUFJLEdBQUcsSUFBSSxLQUFLLEVBQUUsQ0FBQyxLQUFLLElBQU0sT0FBYSxnQkFBVSxXQUFXLElBQUksR0FBSyxJQUFJO0FBQUEsUUFDdEcsT0FBTztBQUNMLGdCQUFNLFFBQVEsSUFBTSxNQUFhLGdCQUFVLFdBQVcsQ0FBQyxJQUFJLEdBQUssSUFBSTtBQUNwRSxnQkFBTSxXQUFXLElBQVksZ0JBQVUsV0FBVyxDQUFDLElBQUksTUFBTSxDQUFHO0FBQ2hFLGtCQUFRLFFBQVE7QUFBQSxRQUNsQjtBQUdBLGNBQU0sV0FBVyxLQUFLLElBQUksR0FBRyxXQUFXLENBQUc7QUFDM0MsY0FBTSxVQUNILEtBQUssSUFBSSxLQUFLLE1BQU0sTUFBTSxHQUFHLElBQUksT0FDaEMsS0FBSyxJQUFJLE9BQU8sTUFBTSxHQUFHLElBQUksS0FBSyxJQUFJLE9BQU8sTUFBTSxHQUFHLElBQUksT0FDMUQsS0FBSyxJQUFJLE9BQU8sTUFBTSxPQUFPLE1BQU0sS0FBSyxHQUFHLElBQUksU0FDakQ7QUFDRixjQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsU0FBUyxJQUFNLE9BQU87QUFFNUMsY0FBTSxLQUFLLE9BQU8sSUFBSTtBQUN0QixjQUFNLEtBQUssT0FBTyxJQUFJO0FBQ3RCLGNBQU0sTUFBTSxPQUFPLEtBQUssT0FBTyxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsQ0FBQyxFQUFFLEdBQUcsQ0FBQyxJQUFJLFFBQVE7QUFDdkUsVUFBRSxPQUFPLEdBQUcsSUFBSSxJQUFJLEVBQUU7QUFBQSxNQUN4QjtBQUNBLFFBQUUscUJBQXFCO0FBQ3ZCLFlBQU0sT0FBTyxJQUFVLFdBQUssR0FBRyxRQUFRO0FBQ3ZDLFlBQU0sUUFBUSxpQkFBaUIsSUFBSSxFQUFFLElBQUk7QUFDekMsV0FBSyxTQUFTLElBQUksSUFBSSxPQUFPLEVBQUU7QUFDL0IsV0FBSyxhQUFhO0FBQ2xCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssTUFBTSxJQUFJLElBQUk7QUFDbkIsV0FBSyxZQUFZLEtBQUssSUFBSTtBQUcxQixZQUFNLFlBQVksSUFBVSxXQUFLLGVBQWUsS0FBSyxNQUFNLE1BQU0sR0FBRyxHQUFHLGFBQWE7QUFDcEYsZ0JBQVUsTUFBTSxJQUFJLEdBQUssTUFBTSxLQUFLLEVBQUU7QUFDdEMsZ0JBQVUsU0FBUyxJQUFJLElBQUksUUFBUSxLQUFLLE1BQU0sRUFBRTtBQUNoRCxnQkFBVSxhQUFhO0FBQ3ZCLFdBQUssTUFBTSxJQUFJLFNBQVM7QUFFeEIsZUFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsY0FBTSxNQUFNLE1BQU0sTUFBTyxJQUFJLElBQUssS0FBSyxLQUFLO0FBQzVDLGNBQU0sVUFBVSxPQUFRLElBQUksSUFBSztBQUNqQyxjQUFNLE9BQU8sSUFBVSxXQUFLLGVBQWUsTUFBTSxPQUFRLElBQUksSUFBSyxPQUFPLE1BQU0sTUFBTSxJQUFJLEdBQUcsR0FBRyxhQUFhO0FBQzVHLGFBQUssTUFBTSxJQUFJLEdBQUssTUFBTSxJQUFJO0FBQzlCLGFBQUssU0FBUztBQUFBLFVBQ1osS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUs7QUFBQSxVQUMxQixRQUFRLE1BQU0sT0FBUSxJQUFJLElBQUs7QUFBQSxVQUMvQixLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSztBQUFBLFFBQzVCO0FBQ0EsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxJQUFJLElBQUk7QUFBQSxNQUNyQjtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVRLFdBQVcsUUFBbUM7QUFDcEQsU0FBSyxXQUFXLElBQVUsb0JBQWMsS0FBSyxLQUFLLElBQUksRUFBRTtBQUN4RCxTQUFLLFNBQVMsUUFBUSxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQ2xDLFVBQU0sTUFBTSxLQUFLLFNBQVMsV0FBVztBQUNyQyxTQUFLLGFBQWEsSUFBSSxhQUFhLElBQUksS0FBSztBQUM1QyxhQUFTLElBQUksR0FBRyxJQUFJLElBQUksT0FBTyxLQUFLO0FBQ2xDLFdBQUssV0FBVyxDQUFDLElBQUksSUFBSSxLQUFLLENBQUM7QUFBQSxJQUNqQztBQUVBLFVBQU0sWUFBWSxrQkFBa0IsUUFBUSxxQ0FBcUMsSUFBSSxLQUFLO0FBQzFGLFVBQU0sV0FBVyxJQUFVLDJCQUFxQjtBQUFBLE1BQzlDLE9BQU8sSUFBVSxZQUFNLFNBQVM7QUFBQSxNQUNoQyxVQUFVLElBQVUsWUFBTSxTQUFTO0FBQUEsTUFDbkMsbUJBQW1CO0FBQUEsTUFDbkIsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsYUFBYSxJQUFVLGNBQVEsTUFBTSxJQUFJO0FBQUEsTUFDekMsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLE1BQ1QsTUFBWTtBQUFBLElBQ2QsQ0FBQztBQUVELFNBQUssWUFBWSxJQUFVLFdBQUssS0FBSyxVQUFVLFFBQVE7QUFDdkQsU0FBSyxVQUFVLFNBQVMsSUFBSSxHQUFHLGFBQWEsRUFBRTtBQUM5QyxTQUFLLE1BQU0sSUFBSSxLQUFLLFNBQVM7QUFBQSxFQUMvQjtBQUFBLEVBRVEsaUJBQXVCO0FBRTdCLFVBQU0sWUFBWTtBQUNsQixTQUFLLGdCQUFnQixJQUFJLGFBQWEsWUFBWSxDQUFDO0FBQ25ELGFBQVMsSUFBSSxHQUFHLElBQUksV0FBVyxLQUFLO0FBQ2xDLFlBQU0sS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQ2xDLFlBQU0sSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUMxQixZQUFNLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTztBQUNsQyxXQUFLLGNBQWMsSUFBSSxJQUFJLENBQUMsSUFBSTtBQUNoQyxXQUFLLGNBQWMsSUFBSSxJQUFJLENBQUMsSUFBSTtBQUNoQyxXQUFLLGNBQWMsSUFBSSxJQUFJLENBQUMsSUFBSTtBQUNoQyxXQUFLLGNBQWMsSUFBSSxJQUFJLENBQUMsSUFBSSxJQUFJO0FBQ3BDLFdBQUssY0FBYyxJQUFJLElBQUksQ0FBQyxJQUFJLElBQUk7QUFDcEMsV0FBSyxjQUFjLElBQUksSUFBSSxDQUFDLElBQUk7QUFBQSxJQUNsQztBQUNBLFVBQU0sVUFBVSxJQUFVLHFCQUFlO0FBQ3pDLFlBQVEsYUFBYSxZQUFZLElBQVUsc0JBQWdCLEtBQUssZUFBZSxDQUFDLENBQUM7QUFDakYsVUFBTSxVQUFVLElBQVUsd0JBQWtCO0FBQUEsTUFDMUMsT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLElBQ1gsQ0FBQztBQUNELFNBQUssWUFBWSxJQUFVLG1CQUFhLFNBQVMsT0FBTztBQUN4RCxTQUFLLFVBQVUsZ0JBQWdCO0FBQy9CLFNBQUssTUFBTSxJQUFJLEtBQUssU0FBUztBQUc3QixVQUFNLFdBQVc7QUFDakIsU0FBSyxlQUFlLElBQUksYUFBYSxXQUFXLENBQUM7QUFDakQsYUFBUyxJQUFJLEdBQUcsSUFBSSxVQUFVLEtBQUs7QUFDakMsWUFBTSxLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFDbEMsWUFBTSxJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDL0IsWUFBTSxJQUFJLGlCQUFpQixHQUFHLENBQUMsSUFBSSxNQUFNLEtBQUssT0FBTyxJQUFJO0FBQ3pELFdBQUssYUFBYSxJQUFJLElBQUksQ0FBQyxJQUFJO0FBQy9CLFdBQUssYUFBYSxJQUFJLElBQUksQ0FBQyxJQUFJLEtBQUssSUFBSSxPQUFPLENBQUM7QUFDaEQsV0FBSyxhQUFhLElBQUksSUFBSSxDQUFDLElBQUk7QUFBQSxJQUNqQztBQUNBLFVBQU0sU0FBUyxJQUFVLHFCQUFlO0FBQ3hDLFdBQU8sYUFBYSxZQUFZLElBQVUsc0JBQWdCLEtBQUssY0FBYyxDQUFDLENBQUM7QUFDL0UsVUFBTSxTQUFTLElBQVUscUJBQWU7QUFBQSxNQUN0QyxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixhQUFhO0FBQUEsTUFDYixTQUFTO0FBQUEsTUFDVCxVQUFnQjtBQUFBLE1BQ2hCLFlBQVk7QUFBQSxJQUNkLENBQUM7QUFDRCxTQUFLLFdBQVcsSUFBVSxhQUFPLFFBQVEsTUFBTTtBQUMvQyxTQUFLLE1BQU0sSUFBSSxLQUFLLFFBQVE7QUFHNUIsVUFBTSxTQUFTO0FBQ2YsU0FBSyxrQkFBa0IsSUFBSSxhQUFhLFNBQVMsQ0FBQztBQUNsRCxhQUFTLElBQUksR0FBRyxJQUFJLFFBQVEsS0FBSztBQUMvQixZQUFNLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTztBQUNsQyxZQUFNLElBQUksS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUMvQixZQUFNLFFBQVEsaUJBQWlCLEdBQUcsQ0FBQztBQUNuQyxXQUFLLGdCQUFnQixJQUFJLElBQUksQ0FBQyxJQUFJO0FBQ2xDLFdBQUssZ0JBQWdCLElBQUksSUFBSSxDQUFDLElBQUksUUFBUSxLQUFLLE9BQU8sSUFBSSxLQUFLLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDOUUsV0FBSyxnQkFBZ0IsSUFBSSxJQUFJLENBQUMsSUFBSTtBQUFBLElBQ3BDO0FBQ0EsVUFBTSxPQUFPLElBQVUscUJBQWU7QUFDdEMsU0FBSyxhQUFhLFlBQVksSUFBVSxzQkFBZ0IsS0FBSyxpQkFBaUIsQ0FBQyxDQUFDO0FBQ2hGLFVBQU0sT0FBTyxJQUFVLHFCQUFlO0FBQUEsTUFDcEMsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sYUFBYTtBQUFBLE1BQ2IsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLElBQ2QsQ0FBQztBQUNELFNBQUssZUFBZSxJQUFVLGFBQU8sTUFBTSxJQUFJO0FBQy9DLFNBQUssTUFBTSxJQUFJLEtBQUssWUFBWTtBQUFBLEVBQ2xDO0FBQUEsRUFFTyxPQUFPLE1BQWMsSUFBWSxTQUFpQixTQUFpQixZQUEwQjtBQUNsRyxTQUFLLFlBQVksTUFBTSxRQUFRO0FBQy9CLFNBQUssWUFBWSxNQUFNLFFBQVE7QUFHL0IsVUFBTSxPQUFPLEtBQUssU0FBUyxXQUFXO0FBQ3RDLFVBQU0sTUFBTSxPQUFPLGFBQWE7QUFDaEMsYUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLE9BQU8sS0FBSztBQUNuQyxZQUFNLEtBQUssS0FBSyxLQUFLLENBQUM7QUFDdEIsWUFBTSxLQUFLLEtBQUssS0FBSyxDQUFDO0FBQ3RCLFlBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxPQUFPLE9BQU8sR0FBRyxJQUFJLEtBQUssSUFBSSxLQUFLLE9BQU8sT0FBTyxHQUFHLElBQUk7QUFDbkYsV0FBSyxLQUFLLEdBQUcsS0FBSyxXQUFXLENBQUMsSUFBSSxJQUFJO0FBQUEsSUFDeEM7QUFDQSxTQUFLLGNBQWM7QUFHbkIsVUFBTSxPQUFPLEtBQUssVUFBVTtBQUM1QixTQUFLLFVBQVUsYUFBYTtBQUM1QixTQUFLLFVBQVUsVUFBVSxhQUFhO0FBQ3RDLFFBQUksS0FBSyxVQUFVLFNBQVM7QUFDMUIsV0FBSyxVQUFVLFNBQVMsSUFBSSxTQUFTLEdBQUcsT0FBTztBQUMvQyxZQUFNLE9BQU8sS0FBSyxVQUFVLFNBQVMsV0FBVztBQUNoRCxlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssY0FBYyxRQUFRLEtBQUssR0FBRztBQUNyRCxhQUFLLGNBQWMsSUFBSSxDQUFDLEtBQUssS0FBSztBQUNsQyxhQUFLLGNBQWMsSUFBSSxDQUFDLEtBQUssS0FBSztBQUNsQyxZQUFJLEtBQUssY0FBYyxJQUFJLENBQUMsSUFBSSxJQUFJO0FBQ2xDLGdCQUFNLEtBQUssS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUNoQyxlQUFLLGNBQWMsSUFBSSxDQUFDLElBQUk7QUFDNUIsZUFBSyxjQUFjLElBQUksQ0FBQyxJQUFJLEtBQUs7QUFBQSxRQUNuQztBQUFBLE1BQ0Y7QUFDQSxXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUdBLFVBQU0sT0FBTyxLQUFLLFNBQVMsU0FBUyxXQUFXO0FBQy9DLGFBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxhQUFhLFFBQVEsS0FBSyxHQUFHO0FBQ3BELFdBQUssYUFBYSxJQUFJLENBQUMsS0FBSyxLQUFLLElBQUksT0FBTyxNQUFNLENBQUMsSUFBSSxLQUFLO0FBQUEsSUFDOUQ7QUFDQSxTQUFLLGNBQWM7QUFHbkIsVUFBTSxPQUFPLEtBQUssYUFBYSxTQUFTLFdBQVc7QUFDbkQsYUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGdCQUFnQixRQUFRLEtBQUssR0FBRztBQUN2RCxXQUFLLGdCQUFnQixJQUFJLENBQUMsS0FBSyxLQUFLO0FBQ3BDLFVBQUksS0FBSyxnQkFBZ0IsSUFBSSxDQUFDLElBQUksTUFBTTtBQUN0QyxjQUFNLFFBQVEsaUJBQWlCLEtBQUssZ0JBQWdCLENBQUMsR0FBRyxLQUFLLGdCQUFnQixJQUFJLENBQUMsQ0FBQztBQUNuRixhQUFLLGdCQUFnQixJQUFJLENBQUMsSUFBSSxLQUFLLElBQUksTUFBTSxRQUFRLEdBQUc7QUFBQSxNQUMxRDtBQUFBLElBQ0Y7QUFDQSxTQUFLLGNBQWM7QUFBQSxFQUNyQjtBQUNGOzs7QUNsa0JBLFlBQVlDLFlBQVc7QUFDdkIsU0FBUyxrQkFBa0I7QUFhM0IsSUFBTSxzQkFBOEQ7QUFBQTtBQUFBLEVBRWxFLGFBQWEsQ0FBQyxPQUFPLElBQUk7QUFBQSxFQUN6QixjQUFjLENBQUMsTUFBTSxJQUFJO0FBQUEsRUFDekIsaUJBQWlCLENBQUMsS0FBSyxJQUFJO0FBQUEsRUFDM0IsaUJBQWlCLENBQUMsTUFBTSxJQUFJO0FBQUE7QUFBQSxFQUc1QixlQUFlLENBQUMsS0FBTyxLQUFLO0FBQUEsRUFDNUIsZUFBZSxDQUFDLElBQU0sS0FBSztBQUFBLEVBQzNCLFlBQVksQ0FBQyxLQUFLLEtBQUs7QUFBQTtBQUFBLEVBQ3ZCLGVBQWUsQ0FBQyxLQUFPLEtBQUs7QUFBQTtBQUFBLEVBQzVCLGlCQUFpQixDQUFDLEtBQU8sS0FBSztBQUFBLEVBQzlCLGVBQWUsQ0FBQyxHQUFLLEdBQUs7QUFBQSxFQUMxQixpQkFBaUIsQ0FBQyxNQUFNLEdBQUs7QUFBQSxFQUM3QixXQUFXLENBQUMsTUFBTSxLQUFLO0FBQUE7QUFBQSxFQUN2QiwwQkFBMEIsQ0FBQyxPQUFPLEdBQUs7QUFBQSxFQUN2QyxVQUFVLENBQUMsSUFBTSxLQUFLO0FBQ3hCO0FBRU8sSUFBTSxnQkFBTixNQUFvQjtBQUFBLEVBQ1QsUUFBUSxJQUFVLGFBQU07QUFBQSxFQUN4QixZQUE4QixDQUFDO0FBQUEsRUFDeEMsZUFBZSxJQUFVLGFBQU07QUFBQSxFQUMvQixnQkFBZ0IsSUFBVSxhQUFNO0FBQUEsRUFDaEMsWUFBWSxJQUFVLGFBQU07QUFBQSxFQUM1QixnQkFBZ0IsSUFBVSxhQUFNO0FBQUEsRUFFL0IsZUFBb0YsQ0FBQztBQUFBLEVBQ3JGLGtCQU1KO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFDUixPQUFPO0FBQUEsSUFDUCxVQUFVO0FBQUEsSUFDVixVQUFVLElBQVUsZUFBUTtBQUFBLElBQzVCLFdBQVcsSUFBVSxlQUFRO0FBQUEsRUFDL0I7QUFBQSxFQUVRLFNBQVMsSUFBSSxXQUFXO0FBQUEsRUFDeEIsWUFBWSxvQkFBSSxJQUF5QjtBQUFBLEVBRWpELE1BQWEsUUFBUSxRQUFzQixjQUE0QixDQUFDLEdBQWtCO0FBQ3hGLFVBQU0sUUFBUTtBQUFBLE1BQ1o7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVE7QUFBQSxNQUNaLE1BQU0sSUFBSSxPQUFPLE1BQU07QUFDckIsWUFBSTtBQUNGLGdCQUFNLE9BQU8sTUFBTSxLQUFLLE9BQU8sVUFBVSxDQUFDO0FBQzFDLGVBQUssTUFBTSxTQUFTLENBQUMsVUFBVTtBQUM3QixnQkFBSyxNQUFxQixRQUFRO0FBQ2hDLG9CQUFNLGFBQWE7QUFDbkIsb0JBQU0sZ0JBQWdCO0FBQUEsWUFDeEI7QUFBQSxVQUNGLENBQUM7QUFDRCxlQUFLLFVBQVUsSUFBSSxHQUFHLEtBQUssS0FBSztBQUFBLFFBQ2xDLFNBQVMsS0FBSztBQUNaLGtCQUFRLEtBQUssdUJBQXVCLEdBQUcsR0FBRztBQUFBLFFBQzVDO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLFNBQUssYUFBYTtBQUNsQixTQUFLLG1CQUFtQixNQUFNO0FBQzlCLFNBQUssVUFBVTtBQUNmLFNBQUssY0FBYztBQUNuQixTQUFLLDJCQUEyQixXQUFXO0FBQzNDLFNBQUssa0JBQWtCO0FBQUEsRUFDekI7QUFBQSxFQUVRLGNBQWMsTUFBMkI7QUFDL0MsVUFBTSxNQUFNLEtBQUssVUFBVSxJQUFJLElBQUk7QUFDbkMsV0FBTyxNQUFNLElBQUksTUFBTSxJQUFJLElBQUksSUFBVSxhQUFNO0FBQUEsRUFDakQ7QUFBQSxFQUVRLGVBQXFCO0FBQzNCLFVBQU0sUUFBUSxLQUFLLGNBQWMsb0NBQW9DO0FBRXJFLFVBQU0sTUFBTSxJQUFVLFlBQUssRUFBRSxjQUFjLEtBQUs7QUFDaEQsUUFBSSxDQUFDLElBQUksUUFBUSxHQUFHO0FBQ2xCLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSTtBQUFBLElBQzlCO0FBQ0EsU0FBSyxhQUFhLElBQUksS0FBSztBQUczQixVQUFNLFVBQVUsSUFBVTtBQUFBLE1BQ3hCLElBQVUsd0JBQWlCLFlBQVksUUFBUSxZQUFZLFNBQVMsS0FBSyxNQUFNLEVBQUU7QUFBQSxNQUNqRixJQUFVLDRCQUFxQixFQUFFLE9BQU8sV0FBVyxXQUFXLEtBQUssQ0FBQztBQUFBLElBQ3RFO0FBQ0EsWUFBUSxTQUFTLElBQUksWUFBWSxHQUFHLFlBQVksSUFBSSxNQUFNLFlBQVksQ0FBQztBQUN2RSxZQUFRLGdCQUFnQjtBQUN4QixTQUFLLE1BQU0sSUFBSSxPQUFPO0FBR3RCLFVBQU0sUUFBUSxJQUFVLGtCQUFXLFNBQVUsS0FBSyxJQUFJLEdBQUc7QUFDekQsVUFBTSxTQUFTLElBQUksR0FBRyxLQUFLLENBQUM7QUFDNUIsU0FBSyxhQUFhLElBQUksS0FBSztBQUUzQixTQUFLLGFBQWEsU0FBUyxJQUFJLFlBQVksR0FBRyxZQUFZLElBQUksTUFBTSxZQUFZLENBQUM7QUFDakYsU0FBSyxNQUFNLElBQUksS0FBSyxZQUFZO0FBQUEsRUFDbEM7QUFBQSxFQUVRLG1CQUFtQixRQUE0QjtBQUNyRCxVQUFNLFFBQVEsS0FBSyxjQUFjLG1DQUFtQztBQUNwRSxVQUFNLE1BQU0sVUFBVSxJQUFJO0FBQzFCLFNBQUssY0FBYyxJQUFJLEtBQUs7QUFDNUIsU0FBSyxjQUFjLFNBQVMsSUFBSSxNQUFNLE9BQU8sS0FBSztBQUNsRCxTQUFLLGNBQWMsU0FBUyxJQUFJLE1BQU0sT0FBTyxHQUFHO0FBQ2hELFdBQU8sSUFBSSxLQUFLLGFBQWE7QUFBQSxFQUMvQjtBQUFBLEVBRVEsWUFBa0I7QUFDeEIsVUFBTSxRQUFRLEtBQUssY0FBYyx3QkFBd0I7QUFDekQsVUFBTSxNQUFNLFVBQVUsSUFBSTtBQUMxQixTQUFLLFVBQVUsSUFBSSxLQUFLO0FBQ3hCLFNBQUssVUFBVSxVQUFVO0FBQ3pCLFNBQUssTUFBTSxJQUFJLEtBQUssU0FBUztBQUc3QixVQUFNLFFBQXlDO0FBQUEsTUFDN0MsQ0FBQyxLQUFLLEtBQUssR0FBRztBQUFBLE1BQ2QsQ0FBQyxHQUFHLEtBQUssR0FBRztBQUFBLE1BQ1osQ0FBQyxJQUFJLEtBQUssQ0FBRztBQUFBLElBQ2Y7QUFDQSxlQUFXLENBQUMsSUFBSSxJQUFJLEtBQUssS0FBSyxPQUFPO0FBQ25DLFlBQU0sSUFBSSxLQUFLLGNBQWMsd0JBQXdCO0FBQ3JELFFBQUUsTUFBTSxVQUFVLElBQUk7QUFDdEIsUUFBRSxTQUFTLElBQUksSUFBSSxpQkFBaUIsSUFBSSxFQUFFLEdBQUcsRUFBRTtBQUMvQyxXQUFLLE1BQU0sSUFBSSxDQUFDO0FBQ2hCLFdBQUssYUFBYSxLQUFLLEVBQUUsTUFBTSxHQUFHLElBQUksSUFBSSxNQUFNLENBQUM7QUFBQSxJQUNuRDtBQUFBLEVBQ0Y7QUFBQSxFQUVRLGdCQUFzQjtBQUM1QixVQUFNLElBQUksaUJBQWlCLGNBQWMsR0FBRyxjQUFjLENBQUM7QUFDM0QsVUFBTSxXQUFXLElBQVU7QUFBQSxNQUN6QixJQUFVLHdCQUFpQixNQUFNLE1BQU0sTUFBTSxFQUFFO0FBQUEsTUFDL0MsSUFBVSw0QkFBcUIsRUFBRSxPQUFPLFdBQVcsV0FBVyxLQUFLLENBQUM7QUFBQSxJQUN0RTtBQUNBLGFBQVMsU0FBUyxJQUFJO0FBQ3RCLGFBQVMsYUFBYTtBQUN0QixhQUFTLGdCQUFnQjtBQUV6QixVQUFNLFdBQVcsSUFBVTtBQUFBLE1BQ3pCLElBQVUsd0JBQWlCLE1BQU0sTUFBTSxNQUFNLEVBQUU7QUFBQSxNQUMvQyxJQUFVLDRCQUFxQjtBQUFBLFFBQzdCLE9BQU87QUFBQSxRQUNQLFVBQVU7QUFBQSxRQUNWLG1CQUFtQjtBQUFBLFFBQ25CLFdBQVc7QUFBQSxNQUNiLENBQUM7QUFBQSxJQUNIO0FBQ0EsYUFBUyxTQUFTLElBQUk7QUFFdEIsVUFBTSxPQUFPLElBQVU7QUFBQSxNQUNyQixJQUFVLHFCQUFjLE1BQU0sTUFBTSxHQUFHLEVBQUU7QUFBQSxNQUN6QyxJQUFVLDRCQUFxQixFQUFFLE9BQU8sV0FBVyxVQUFVLFdBQVcsbUJBQW1CLEtBQUssQ0FBQztBQUFBLElBQ25HO0FBQ0EsU0FBSyxTQUFTLElBQUksS0FBSyxLQUFLO0FBQzVCLFNBQUssU0FBUyxJQUFJO0FBRWxCLFNBQUssY0FBYyxJQUFJLFVBQVUsVUFBVSxJQUFJO0FBQy9DLFNBQUssY0FBYyxTQUFTLElBQUksY0FBYyxHQUFHLEdBQUcsY0FBYyxDQUFDO0FBQ25FLFNBQUssTUFBTSxJQUFJLEtBQUssYUFBYTtBQUFBLEVBQ25DO0FBQUEsRUFFUSxpQkFBaUIsR0FBVyxHQUFXLGNBQWMsS0FBYztBQUN6RSxRQUFJLEtBQUssTUFBTSxJQUFJLFlBQVksR0FBRyxJQUFJLFlBQVksQ0FBQyxJQUFJLFlBQVksU0FBUyxJQUFLLFFBQU87QUFDeEYsUUFBSSxLQUFLLE1BQU0sSUFBSSxjQUFjLEdBQUcsSUFBSSxjQUFjLENBQUMsSUFBSSxJQUFLLFFBQU87QUFDdkUsUUFBSSxLQUFLLE1BQU0sSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEVBQUssUUFBTztBQUNoRCxlQUFXLENBQUMsSUFBSSxFQUFFLEtBQUssT0FBTyxPQUFPLG1CQUFtQixHQUFHO0FBQ3pELFVBQUksS0FBSyxNQUFNLElBQUksSUFBSSxJQUFJLEVBQUUsSUFBSSxZQUFhLFFBQU87QUFBQSxJQUN2RDtBQUNBLFdBQU87QUFBQSxFQUNUO0FBQUEsRUFFUSwyQkFBMkIsYUFBaUM7QUFHbEUsVUFBTSxZQUE4RDtBQUFBO0FBQUEsTUFFbEUsQ0FBQyxLQUFPLEtBQUssTUFBTSxNQUFNLElBQUk7QUFBQSxNQUM3QixDQUFDLE9BQU8sTUFBTSxNQUFNLE9BQU8sS0FBSztBQUFBLE1BQ2hDLENBQUMsT0FBTyxNQUFNLE1BQU0sTUFBTSxJQUFJO0FBQUEsTUFDOUIsQ0FBQyxPQUFPLE1BQU0sTUFBTSxPQUFPLEtBQUs7QUFBQSxNQUNoQyxDQUFDLE1BQU0sTUFBTSxNQUFNLE1BQU0sSUFBSTtBQUFBLE1BQzdCLENBQUMsS0FBSyxNQUFNLE1BQU0sT0FBTyxLQUFLO0FBQUEsTUFDOUIsQ0FBQyxLQUFLLE1BQU0sS0FBTSxNQUFNLElBQUk7QUFBQSxNQUM1QixDQUFDLE1BQU0sT0FBTyxNQUFNLE9BQU8sS0FBSztBQUFBLE1BQ2hDLENBQUMsTUFBTSxLQUFLLE1BQU0sTUFBTSxJQUFLO0FBQUEsTUFDN0IsQ0FBQyxNQUFNLE1BQU0sTUFBTSxPQUFPLElBQUk7QUFBQSxNQUM5QixDQUFDLE9BQU8sTUFBTSxNQUFNLE1BQU0sS0FBSztBQUFBLElBQ2pDO0FBQ0EsZUFBVyxDQUFDLEdBQUcsR0FBRyxJQUFJLFlBQVksTUFBTSxLQUFLLFdBQVc7QUFDdEQsVUFBSSxDQUFDLEtBQUssaUJBQWlCLEdBQUcsR0FBRyxDQUFHLEVBQUc7QUFDdkMsWUFBTSxZQUFZLGFBQWEscUNBQXFDO0FBQ3BFLFlBQU0sT0FBTyxLQUFLLGNBQWMsU0FBUztBQUN6QyxXQUFLLE1BQU0sVUFBVSxFQUFFO0FBRXZCLFlBQU0sS0FBSyxJQUFJO0FBQ2YsWUFBTSxLQUFLLEtBQUs7QUFDaEIsV0FBSyxTQUFTLElBQUksS0FBSyxNQUFNLENBQUMsSUFBSSxFQUFFLElBQUk7QUFDeEMsV0FBSyxTQUFTLElBQUksR0FBRyxpQkFBaUIsR0FBRyxDQUFDLElBQUksTUFBTSxDQUFDO0FBQ3JELFdBQUssU0FBUyxDQUFDLE1BQU07QUFDbkIsWUFBSyxFQUFpQixRQUFRO0FBQzVCLFlBQUUsZ0JBQWdCO0FBQUEsUUFDcEI7QUFBQSxNQUNGLENBQUM7QUFDRCxXQUFLLE1BQU0sSUFBSSxJQUFJO0FBQUEsSUFDckI7QUFHQSxVQUFNLHFCQUE4RDtBQUFBO0FBQUEsTUFFbEUsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxJQUFJLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDaEIsQ0FBQyxHQUFHLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDZixDQUFDLElBQUksS0FBSyxHQUFHLEdBQUc7QUFBQSxNQUNoQixDQUFDLElBQUksS0FBSyxHQUFHLEdBQUc7QUFBQSxNQUNoQixDQUFDLElBQUksS0FBSyxHQUFHLEdBQUc7QUFBQSxNQUNoQixDQUFDLElBQUksS0FBSyxHQUFHLEdBQUc7QUFBQSxNQUNoQixDQUFDLElBQUksSUFBSSxHQUFHLEdBQUc7QUFBQSxNQUNmLENBQUMsS0FBSyxLQUFLLEdBQUcsR0FBRztBQUFBLE1BQ2pCLENBQUMsS0FBSyxLQUFLLEdBQUcsR0FBRztBQUFBLE1BQ2pCLENBQUMsSUFBSSxLQUFLLEdBQUcsR0FBRztBQUFBLE1BQ2hCLENBQUMsR0FBRyxLQUFLLEdBQUcsR0FBRztBQUFBLE1BQ2YsQ0FBQyxJQUFJLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDaEIsQ0FBQyxLQUFLLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDakIsQ0FBQyxJQUFJLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDaEIsQ0FBQyxHQUFHLEtBQUssR0FBRyxHQUFHO0FBQUEsTUFDZixDQUFDLElBQUksS0FBSyxHQUFHLEdBQUc7QUFBQSxJQUNsQjtBQUVBLFVBQU0sbUJBQTRDLENBQUM7QUFDbkQsdUJBQW1CLFFBQVEsQ0FBQyxDQUFDLElBQUksSUFBSSxPQUFPLE1BQU0sR0FBRyxTQUFTO0FBQzVELGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sTUFBTSxPQUFPLE1BQU8sSUFBSSxRQUFTLEtBQUssS0FBSyxJQUFJO0FBQ3JELGNBQU0sSUFBSSxNQUFNLElBQUksU0FBUyxPQUFPLFVBQVUsT0FBUSxJQUFJLElBQUs7QUFDL0QsY0FBTSxLQUFLLEtBQUssS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUNoQyxjQUFNLEtBQUssS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJO0FBQ2hDLFlBQUksQ0FBQyxLQUFLLGlCQUFpQixJQUFJLElBQUksR0FBRyxFQUFHO0FBQ3pDLFlBQUksaUJBQWlCLEtBQUssQ0FBQyxDQUFDLElBQUksRUFBRSxNQUFNLEtBQUssTUFBTSxLQUFLLElBQUksS0FBSyxFQUFFLElBQUksR0FBRyxFQUFHO0FBRTdFLHlCQUFpQixLQUFLLENBQUMsSUFBSSxFQUFFLENBQUM7QUFDOUIsY0FBTSxXQUFXLE9BQU8sS0FBSyxNQUFNO0FBQ25DLGNBQU0sT0FBTyxLQUFLO0FBQUEsVUFDaEIsVUFBVSx3Q0FBd0M7QUFBQSxRQUNwRDtBQUNBLGNBQU0sS0FBSyxRQUFTLE9BQU8sSUFBSSxJQUFJLEtBQUssSUFBSztBQUM3QyxhQUFLLE1BQU0sVUFBVSxFQUFFO0FBQ3ZCLGFBQUssU0FBUyxLQUFLLE9BQU8sTUFBTSxJQUFJLFFBQVEsS0FBSyxLQUFLO0FBQ3RELGFBQUssU0FBUyxJQUFJLElBQUksaUJBQWlCLElBQUksRUFBRSxJQUFJLE1BQU0sRUFBRTtBQUN6RCxhQUFLLFNBQVMsQ0FBQyxNQUFNO0FBQ25CLGNBQUssRUFBaUIsUUFBUTtBQUM1QixjQUFFLGdCQUFnQjtBQUFBLFVBQ3BCO0FBQUEsUUFDRixDQUFDO0FBQ0QsYUFBSyxNQUFNLElBQUksSUFBSTtBQUFBLE1BQ3JCO0FBQUEsSUFDRixDQUFDO0FBR0QsUUFBSSxZQUFZLFNBQVMsR0FBRztBQUMxQixrQkFBWSxRQUFRLENBQUMsTUFBTSxFQUFFLGtCQUFrQixJQUFJLENBQUM7QUFDcEQsWUFBTSxZQUFZLElBQVUsaUJBQVU7QUFDdEMsWUFBTSxZQUFZLElBQVUsZUFBUTtBQUNwQyxZQUFNLFlBQVksSUFBVSxlQUFRO0FBQ3BDLFlBQU0sU0FBUyxJQUFVLGVBQVE7QUFDakMsWUFBTSxZQUFZLElBQVUsZUFBUTtBQUNwQyxZQUFNLGNBQWMsSUFBVSxlQUFRO0FBRXRDLHVCQUFpQixRQUFRLENBQUMsQ0FBQyxJQUFJLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRyxRQUFRO0FBQ3RELGNBQU0sWUFBWSxZQUFZLEdBQUc7QUFDakMsWUFBSSxDQUFDLFVBQVc7QUFDaEIsY0FBTSxRQUFRLGlCQUFpQixJQUFJLEVBQUUsSUFBSTtBQUV6QyxjQUFNLFlBQVksS0FBSyxNQUFNLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDM0Msa0JBQVUsZ0JBQWdCLFVBQVUsV0FBVztBQUcvQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDMUIsZ0JBQU0sYUFBYyxJQUFJLEtBQUssTUFBTyxPQUFPLEtBQUssSUFBSSxNQUFNLE1BQU0sQ0FBQyxJQUFJO0FBQ3JFLGdCQUFNLE1BQU0sWUFBWTtBQUN4QixnQkFBTSxPQUFPLEtBQUssSUFBSSxHQUFHO0FBQ3pCLGdCQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUc7QUFFekIsb0JBQVUsSUFBSSxLQUFLLE9BQU8sS0FBSyxNQUFNLFFBQVEsS0FBSyxLQUFNLEtBQUssT0FBTyxLQUFLLElBQUk7QUFDN0Usb0JBQVUsSUFBSSxJQUFJLFFBQVEsS0FBSyxNQUFNLEVBQUU7QUFDdkMsaUJBQU8sS0FBSyxTQUFTLEVBQUUsSUFBSSxTQUFTLEVBQUUsVUFBVTtBQUNoRCxvQkFBVSxJQUFJLFdBQVcsTUFBTTtBQUUvQixnQkFBTSxPQUFPLFVBQVUsZ0JBQWdCLFdBQVcsS0FBSztBQUN2RCxjQUFJLEtBQUssU0FBUyxLQUFLLEtBQUssQ0FBQyxFQUFFLE1BQU0sSUFBSSxLQUFLO0FBQzVDLGtCQUFNLE1BQU0sS0FBSyxDQUFDO0FBQ2xCLGdCQUFJLElBQUksTUFBTTtBQUNaLDBCQUFZLEtBQUssSUFBSSxLQUFLLE1BQU0sRUFBRSxhQUFhLFNBQVMsRUFBRSxVQUFVO0FBQUEsWUFDdEUsT0FBTztBQUNMLDBCQUFZLElBQUksTUFBTSxLQUFLLElBQUksRUFBRSxVQUFVO0FBQUEsWUFDN0M7QUFDQSxrQkFBTSxRQUFRLEtBQUssY0FBYywrQkFBK0I7QUFDaEUsa0JBQU0sS0FBSyxRQUFTLE1BQU0sS0FBSyxJQUFLO0FBQ3BDLGtCQUFNLE1BQU0sVUFBVSxFQUFFO0FBQ3hCLGtCQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssRUFBRSxnQkFBZ0IsYUFBYSxLQUFLO0FBQ2pFLGtCQUFNLFNBQVMsSUFBSSxLQUFLLE1BQU0sWUFBWSxHQUFHLFlBQVksQ0FBQztBQUMxRCxrQkFBTSxTQUFTLENBQUMsTUFBTTtBQUNwQixrQkFBSyxFQUFpQixRQUFRO0FBQzVCLGtCQUFFLGFBQWE7QUFDZixrQkFBRSxnQkFBZ0I7QUFBQSxjQUNwQjtBQUFBLFlBQ0YsQ0FBQztBQUNELGlCQUFLLE1BQU0sSUFBSSxLQUFLO0FBQUEsVUFDdEI7QUFBQSxRQUNGO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUdBLFVBQU0sV0FBNEQ7QUFBQSxNQUNoRSxDQUFDLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUztBQUFBLE1BQzdCLENBQUMsSUFBSSxJQUFJLEtBQUssS0FBSyxTQUFTO0FBQUEsTUFDNUIsQ0FBQyxJQUFJLElBQUksR0FBSyxLQUFLLFNBQVM7QUFBQSxNQUM1QixDQUFDLEdBQUcsSUFBSSxNQUFNLEtBQUssU0FBUztBQUFBLE1BQzVCLENBQUMsSUFBSSxJQUFJLEtBQUssS0FBSyxTQUFTO0FBQUEsTUFDNUIsQ0FBQyxJQUFJLElBQUksTUFBTSxLQUFLLFNBQVM7QUFBQSxNQUM3QixDQUFDLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUztBQUFBLE1BQzdCLENBQUMsSUFBSSxJQUFJLEtBQUssS0FBSyxTQUFTO0FBQUEsTUFDNUIsQ0FBQyxHQUFHLElBQUksS0FBSyxHQUFLLFNBQVM7QUFBQSxNQUMzQixDQUFDLEdBQUcsSUFBSSxNQUFNLEtBQUssU0FBUztBQUFBLE1BQzVCLENBQUMsS0FBSyxJQUFJLEtBQUssS0FBSyxTQUFTO0FBQUEsTUFDN0IsQ0FBQyxJQUFJLElBQUksTUFBTSxLQUFLLFNBQVM7QUFBQSxJQUMvQjtBQUNBLGVBQVcsQ0FBQyxHQUFHLEdBQUcsSUFBSSxLQUFLLEdBQUcsS0FBSyxVQUFVO0FBQzNDLFlBQU0sTUFBTSxLQUFLLGNBQWMsMkJBQTJCO0FBQzFELFVBQUksTUFBTSxVQUFVLEVBQUU7QUFDdEIsVUFBSSxTQUFTLElBQUk7QUFDakIsVUFBSSxTQUFTLElBQUksR0FBRyxpQkFBaUIsR0FBRyxDQUFDLElBQUksTUFBTSxDQUFDO0FBQ3BELFVBQUksU0FBUyxDQUFDLE1BQU07QUFDbEIsWUFBSyxFQUFpQixRQUFRO0FBQzVCLGdCQUFNLE1BQVEsRUFBaUIsU0FBd0MsTUFBTTtBQUM3RSxjQUFJLE1BQU0sSUFBSSxHQUFHO0FBQ2pCLFVBQUMsRUFBaUIsV0FBVztBQUFBLFFBQy9CO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxNQUFNLElBQUksR0FBRztBQUFBLElBQ3BCO0FBR0EsVUFBTSxZQUE2QztBQUFBLE1BQ2pELENBQUMsS0FBSyxLQUFLLEdBQUc7QUFBQSxNQUNkLENBQUMsS0FBSyxLQUFLLENBQUc7QUFBQSxNQUNkLENBQUMsSUFBSSxLQUFLLEdBQUc7QUFBQSxNQUNiLENBQUMsR0FBRyxLQUFLLElBQUk7QUFBQSxNQUNiLENBQUMsSUFBSSxLQUFLLElBQUk7QUFBQSxNQUNkLENBQUMsS0FBSyxLQUFLLElBQUk7QUFBQSxNQUNmLENBQUMsS0FBSyxLQUFLLEdBQUc7QUFBQSxNQUNkLENBQUMsR0FBRyxLQUFLLEdBQUc7QUFBQSxNQUNaLENBQUMsSUFBSSxLQUFLLElBQUk7QUFBQSxNQUNkLENBQUMsSUFBSSxLQUFLLEdBQUc7QUFBQSxJQUNmO0FBQ0EsZUFBVyxDQUFDLEdBQUcsR0FBRyxFQUFFLEtBQUssV0FBVztBQUNsQyxZQUFNLE9BQU8sS0FBSyxjQUFjLGlDQUFpQztBQUNqRSxXQUFLLE1BQU0sVUFBVSxFQUFFO0FBQ3ZCLFdBQUssU0FBUyxJQUFJLElBQUk7QUFDdEIsV0FBSyxTQUFTLElBQUksR0FBRyxpQkFBaUIsR0FBRyxDQUFDLElBQUksTUFBTSxDQUFDO0FBQ3JELFdBQUssTUFBTSxJQUFJLElBQUk7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLG9CQUEwQjtBQUNoQyxrQkFBYyxRQUFRLENBQUMsS0FBSyxRQUFRO0FBQ2xDLFlBQU0sQ0FBQyxHQUFHLENBQUMsSUFBSSxvQkFBb0IsSUFBSSxFQUFFO0FBQ3pDLFlBQU0sSUFBSSxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLFlBQU0sT0FBTyxJQUFVLGFBQU07QUFDN0IsV0FBSyxTQUFTLElBQUksR0FBRyxHQUFHLENBQUM7QUFFekIsWUFBTSxnQkFBZ0IsSUFBVSxhQUFNO0FBQ3RDLFlBQU0sZUFBZSxJQUFVLGFBQU07QUFFckMsVUFBSSxJQUFJLFNBQVMsV0FBVztBQUUxQixjQUFNLFFBQVEsS0FBSyxjQUFjLElBQUksYUFBYSxnQ0FBZ0M7QUFDbEYsY0FBTSxNQUFNLFVBQVUsSUFBSTtBQUMxQixxQkFBYSxJQUFJLEtBQUs7QUFFdEIsY0FBTSxPQUFPLEtBQUssY0FBYywyQkFBMkI7QUFDM0QsYUFBSyxNQUFNLFVBQVUsSUFBSTtBQUN6QixhQUFLLFNBQVMsSUFBSSxPQUFPLE9BQU8sSUFBSTtBQUNwQyxhQUFLLFNBQVMsSUFBSTtBQUNsQixjQUFNLE9BQU8sS0FBSyxjQUFjLDJCQUEyQjtBQUMzRCxhQUFLLE1BQU0sVUFBVSxJQUFJO0FBQ3pCLGFBQUssU0FBUyxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQ2xDLGFBQUssU0FBUyxJQUFJO0FBQ2xCLHNCQUFjLElBQUksTUFBTSxJQUFJO0FBQUEsTUFDOUIsT0FBTztBQUVMLGNBQU0sV0FDSixJQUFJLFlBQVksYUFDWixxQ0FDQTtBQUNOLGNBQU0sT0FBTyxLQUFLLGNBQWMsUUFBUTtBQUN4QyxhQUFLLE1BQU0sVUFBVSxJQUFJLFlBQVksYUFBYSxPQUFPLElBQUk7QUFDN0Qsc0JBQWMsSUFBSSxJQUFJO0FBR3RCLGNBQU0sV0FBVyxJQUFVO0FBQUEsVUFDekIsSUFBVSwyQkFBb0IsTUFBTSxDQUFDO0FBQUEsVUFDckMsSUFBVSw0QkFBcUI7QUFBQSxZQUM3QixPQUFPLElBQUk7QUFBQSxZQUNYLFVBQVUsSUFBSTtBQUFBLFlBQ2QsbUJBQW1CO0FBQUEsWUFDbkIsV0FBVztBQUFBLFVBQ2IsQ0FBQztBQUFBLFFBQ0g7QUFDQSxpQkFBUyxTQUFTLElBQUksR0FBRyxJQUFJLFlBQVksYUFBYSxPQUFPLE1BQU0sQ0FBQztBQUNwRSxxQkFBYSxJQUFJLFFBQVE7QUFBQSxNQUMzQjtBQUVBLFlBQU0sVUFBVSxJQUFVLG9CQUFhLE1BQU0sTUFBTSxFQUFFO0FBQ3JELGNBQVEsUUFBUSxDQUFDLEtBQUssS0FBSyxDQUFDO0FBQzVCLFlBQU0sVUFBVSxJQUFVLHlCQUFrQjtBQUFBLFFBQzFDLE9BQU8sSUFBSTtBQUFBLFFBQ1gsTUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLFFBQ2IsU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUNELFlBQU0sYUFBYSxJQUFVLFlBQUssU0FBUyxPQUFPO0FBQ2xELGlCQUFXLFNBQVMsSUFBSTtBQUV4QixZQUFNLGNBQWMsSUFBVSxrQkFBVyxJQUFVLGFBQU0sSUFBSSxPQUFPLEdBQUcsS0FBSyxLQUFLLEdBQUc7QUFDcEYsa0JBQVksU0FBUyxJQUFJLEdBQUcsR0FBSyxDQUFDO0FBRWxDLFdBQUssSUFBSSxlQUFlLGNBQWMsWUFBWSxXQUFXO0FBQzdELFdBQUssTUFBTSxJQUFJLElBQUk7QUFFbkIsV0FBSyxVQUFVLEtBQUs7QUFBQSxRQUNsQixLQUFLLElBQUk7QUFBQSxRQUNUO0FBQUEsUUFDQSxlQUFlLE1BQU0sSUFBSSxVQUFVO0FBQUEsUUFDbkMsV0FBVztBQUFBLFFBQ1gsbUJBQW1CO0FBQUEsUUFDbkI7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1A7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNILENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFTyxpQkFBaUIsTUFBNEI7QUFFbEQsVUFBTSxTQUFTLEtBQUssb0JBQW9CLEtBQUs7QUFDN0MsVUFBTSxPQUFPLEtBQUssUUFBUSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQzVDLFVBQU0sT0FBTyxLQUFLLFFBQVEsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUM1QyxVQUFNLE9BQU8saUJBQWlCLE1BQU0sSUFBSTtBQUV4QyxTQUFLLGdCQUFnQixTQUFTLElBQUksS0FBSyxJQUFJLEtBQUssS0FBSyxHQUFHLEtBQUssSUFBSSxHQUFHO0FBQ3BFLFNBQUssZ0JBQWdCLFVBQVUsSUFBSSxNQUFNLE1BQU0sSUFBSTtBQUNuRCxTQUFLLGdCQUFnQixRQUFRO0FBQzdCLFNBQUssZ0JBQWdCLFNBQVM7QUFDOUIsU0FBSyxVQUFVLFNBQVMsS0FBSyxLQUFLLGdCQUFnQixRQUFRO0FBQzFELFNBQUssVUFBVSxVQUFVO0FBRXpCLFNBQUssSUFBSTtBQUNULFNBQUssSUFBSTtBQUNULFNBQUssSUFBSTtBQUNULFNBQUssTUFBTSxTQUFTLElBQUksTUFBTSxNQUFNLElBQUk7QUFDeEMsU0FBSyxxQkFBcUI7QUFFMUIsU0FBSyxpQkFBaUIsS0FBSyxnQkFBZ0IsS0FBSyxLQUFLLElBQUksVUFBVTtBQUFBLEVBQ3JFO0FBQUEsRUFFTyxvQkFBMEI7QUFDL0IsU0FBSyxVQUFVLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDakMsUUFBRSxZQUFZO0FBQ2QsUUFBRSxvQkFBb0I7QUFDdEIsUUFBRSxnQkFBZ0IsTUFBTSxFQUFFLElBQUksVUFBVTtBQUN4QyxRQUFFLElBQUksRUFBRTtBQUNSLFFBQUUsSUFBSSxFQUFFO0FBQ1IsUUFBRSxJQUFJLGlCQUFpQixFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQy9CLFFBQUUsTUFBTSxTQUFTLElBQUksRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDbEMsUUFBRSxXQUFXLFVBQVU7QUFDdkIsUUFBRSxZQUFZLFlBQVk7QUFDMUIsUUFBRSxhQUFhLFVBQVU7QUFBQSxJQUMzQixDQUFDO0FBQ0QsU0FBSyxhQUFhLFNBQVMsSUFBSSxZQUFZLEdBQUcsWUFBWSxJQUFJLE1BQU0sWUFBWSxDQUFDO0FBQ2pGLFNBQUssYUFBYSxTQUFTLElBQUksR0FBRyxHQUFHLENBQUM7QUFBQSxFQUN4QztBQUFBLEVBRU8sT0FDTCxNQUNBLElBQ0EsWUFDQSxZQUNBLE9BQ0EsaUJBQ007QUFFTixVQUFNLFVBQVUsYUFBYSxRQUFRO0FBQ3JDLFVBQU0sVUFBVSxhQUFhLE9BQU87QUFDcEMsVUFBTSxVQUFVLGFBQWEsUUFBUTtBQUNyQyxTQUFLLGNBQWMsU0FBUztBQUFBLE1BQzFCLElBQVU7QUFBQSxRQUNSLFVBQVUsS0FBSyxJQUFJLE9BQU8sR0FBRyxJQUFJO0FBQUEsUUFDakMsVUFBVSxLQUFLLElBQUksT0FBTyxHQUFHLElBQUk7QUFBQSxRQUNqQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLEtBQUssSUFBSSxHQUFHLEtBQUssRUFBRTtBQUFBLElBQ3JCO0FBR0EsVUFBTSxXQUFXLEtBQUssY0FBYyxTQUFTLENBQUM7QUFDOUMsUUFBSSxVQUFVO0FBQ1osZUFBUyxTQUFTLElBQUksT0FBTztBQUFBLElBQy9CO0FBR0EsZUFBVyxRQUFRLEtBQUssV0FBVztBQUNqQyxVQUFJLEtBQUssV0FBVztBQUNsQixhQUFLLFdBQVcsVUFBVTtBQUMxQixhQUFLLFlBQVksWUFBWTtBQUM3QixhQUFLLGFBQWEsTUFBTSxLQUFLLElBQVUsZUFBUSxNQUFNLE1BQU0sSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQ3JGO0FBQUEsTUFDRjtBQUVBLFlBQU0sWUFBWSxDQUFDLEtBQUssSUFBSSxnQkFBZ0IsYUFBYTtBQUN6RCxZQUFNLGNBQWMsWUFBYSxhQUFhLE9BQU8sSUFBTztBQUM1RCxXQUFLLGFBQWEsTUFBTTtBQUFBLFFBQ3RCLElBQVUsZUFBUSxhQUFhLGFBQWEsV0FBVztBQUFBLFFBQ3ZELEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQztBQUFBLE1BQ3BCO0FBQ0EsV0FBSyxhQUFhLFNBQVMsSUFBSSxLQUFLLElBQUksT0FBTyxNQUFNLEtBQUssQ0FBQyxJQUFJO0FBRy9ELFlBQU0sYUFDSCxVQUFVLEtBQUssS0FBSyxJQUFJLFNBQVMsYUFDakMsU0FBUyxLQUFLLEtBQUssSUFBSSxTQUFTO0FBQ25DLFlBQU0sUUFBUSxNQUFNLE1BQU0sS0FBSyxJQUFJLE9BQU8sTUFBTSxLQUFLLENBQUM7QUFDdEQsV0FBSyxXQUFXLE1BQU0sVUFBVSxPQUFPLFFBQVEsUUFBUSxhQUFhLE9BQU8sRUFBRTtBQUM3RSxZQUFNLFVBQVUsS0FBSyxXQUFXO0FBQ2hDLGNBQVEsVUFBVSxZQUFhLGFBQWEsT0FBTyxhQUFhLE9BQU8sTUFBTztBQUM5RSxXQUFLLFlBQVksWUFBWSxZQUFhLGFBQWEsTUFBTSxNQUFNLFFBQVEsTUFBTztBQUFBLElBQ3BGO0FBR0EsUUFBSSxLQUFLLGdCQUFnQixRQUFRO0FBQy9CLFdBQUssZ0JBQWdCLFNBQVM7QUFDOUIsWUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssZ0JBQWdCLFFBQVEsS0FBSyxnQkFBZ0IsUUFBUTtBQUNoRixXQUFLLFVBQVUsU0FBUztBQUFBLFFBQ3RCLEtBQUssZ0JBQWdCO0FBQUEsUUFDckIsS0FBSyxnQkFBZ0I7QUFBQSxRQUNyQjtBQUFBLE1BQ0Y7QUFDQSxXQUFLLFVBQVUsU0FBUyxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxLQUFLLEtBQUssQ0FBQyxDQUFDLElBQUk7QUFDbkUsV0FBSyxVQUFVLFNBQVMsSUFBSSxLQUFLLElBQUksSUFBSSxFQUFFLElBQUk7QUFDL0MsVUFBSSxLQUFLLEdBQUc7QUFDVixhQUFLLGdCQUFnQixTQUFTO0FBQzlCLGFBQUssVUFBVSxVQUFVO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBR0EsZUFBVyxLQUFLLEtBQUssY0FBYztBQUNqQyxZQUFNLEtBQUssRUFBRSxLQUFLLEtBQUssSUFBSSxPQUFPLE1BQU0sRUFBRSxLQUFLLElBQUk7QUFDbkQsWUFBTSxLQUFLLEVBQUUsS0FBSyxLQUFLLElBQUksT0FBTyxPQUFPLEVBQUUsS0FBSyxJQUFJO0FBQ3BELFFBQUUsS0FBSyxTQUFTLElBQUksSUFBSSxpQkFBaUIsSUFBSSxFQUFFLEdBQUcsRUFBRTtBQUNwRCxRQUFFLEtBQUssU0FBUyxJQUFJLEtBQUssSUFBSSxPQUFPLE1BQU0sRUFBRSxLQUFLLElBQUksSUFBSSxNQUFNO0FBQUEsSUFDakU7QUFHQSxRQUFJLGtCQUFrQixHQUFHO0FBQ3ZCLFlBQU0sT0FBTyxLQUFLLElBQUksaUJBQWlCLElBQUksSUFBSTtBQUMvQyxXQUFLLGFBQWEsU0FBUztBQUFBLFFBQ3pCLFlBQVksSUFBSSxLQUFLLElBQUksa0JBQWtCLENBQUMsSUFBSTtBQUFBLFFBQ2hELFlBQVksSUFBSSxPQUFPO0FBQUEsUUFDdkIsWUFBWSxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BDO0FBQ0EsV0FBSyxhQUFhLFNBQVMsSUFBSSxrQkFBa0I7QUFBQSxJQUNuRCxPQUFPO0FBQ0wsV0FBSyxhQUFhLFNBQVMsSUFBSSxZQUFZLElBQUksT0FBTyxLQUFLLElBQUksT0FBTyxHQUFHLElBQUk7QUFDN0UsV0FBSyxhQUFhLFNBQVMsSUFBSSxLQUFLLElBQUksT0FBTyxHQUFHLElBQUk7QUFBQSxJQUN4RDtBQUFBLEVBQ0Y7QUFDRjs7O0FQcm1CQSxJQUFNLDRCQUE0QjtBQUNsQyxJQUFNLGVBQWU7QUFDckIsSUFBTSxnQkFBZ0I7QUFFZixJQUFNLGNBQU4sTUFBa0I7QUFBQSxFQUNmO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBQ0E7QUFBQSxFQUNBLFFBQVEsSUFBVSxhQUFNO0FBQUEsRUFDeEI7QUFBQSxFQUNBO0FBQUEsRUFDQTtBQUFBLEVBRUE7QUFBQSxFQUNBO0FBQUEsRUFDQSxRQUFRLElBQUksYUFBYTtBQUFBLEVBQ3pCO0FBQUEsRUFFQSxlQUFlLFNBQVMsZUFBZSxxQkFBcUI7QUFBQSxFQUM1RCxTQUFTLFNBQVMsZUFBZSxlQUFlO0FBQUEsRUFDaEQsU0FBUyxTQUFTLGVBQWUsZUFBZTtBQUFBLEVBRWhELFNBQXFCO0FBQUEsRUFDckIsU0FBUztBQUFBLEVBQ1QsUUFBUTtBQUFBLEVBQ1IsYUFBYTtBQUFBLEVBQ2IsaUJBQWlCO0FBQUEsRUFDakIsV0FBVztBQUFBLEVBRVgsYUFBYTtBQUFBLEVBQ2IsZ0JBQWdCO0FBQUEsRUFDaEIsYUFBYTtBQUFBLEVBRWIsYUFBYTtBQUFBLEVBQ2IsY0FBYztBQUFBLEVBQ2QsaUJBQXdDO0FBQUEsRUFDeEMsc0JBQXNCO0FBQUEsRUFDdEIsY0FBYyxvQkFBSSxJQUFrQjtBQUFBLEVBQ3BDLFVBQXdCLEVBQUUsaUJBQWlCLE1BQU0sV0FBVyxHQUFHLGtCQUFrQixDQUFDLEVBQUU7QUFBQTtBQUFBLEVBR3BGLFlBQVksSUFBVSxlQUFRLElBQUksS0FBSyxHQUFHO0FBQUEsRUFDMUMsWUFBWSxJQUFVLGVBQVE7QUFBQSxFQUM5QixNQUFNO0FBQUE7QUFBQSxFQUNOLFFBQVE7QUFBQSxFQUNSLGFBQWE7QUFBQSxFQUNiLFdBQVc7QUFBQTtBQUFBLEVBR1gsT0FBTyxvQkFBSSxJQUFZO0FBQUEsRUFDdkIsZ0JBQWdCO0FBQUEsRUFDaEIsaUJBQWlCO0FBQUEsRUFDakIsZUFBZTtBQUFBLEVBQ2YsZUFBZTtBQUFBLEVBRWYsZ0JBSUc7QUFBQSxFQUVYLFlBQVksUUFBMkIsUUFBcUI7QUFDMUQsU0FBSyxTQUFTO0FBQ2QsU0FBSyxXQUFXLElBQVUscUJBQWMsRUFBRSxRQUFRLFdBQVcsTUFBTSxpQkFBaUIsbUJBQW1CLENBQUM7QUFDeEcsU0FBSyxTQUFTLGNBQWMsS0FBSyxJQUFJLE9BQU8sa0JBQWtCLENBQUMsQ0FBQztBQUNoRSxTQUFLLFNBQVMsbUJBQXlCO0FBQ3ZDLFNBQUssU0FBUyxjQUFvQjtBQUNsQyxTQUFLLFNBQVMsc0JBQXNCO0FBQ3BDLFNBQUssU0FBUyxVQUFVLFVBQVU7QUFDbEMsU0FBSyxTQUFTLFVBQVUsT0FBYTtBQUVyQyxTQUFLLFFBQVEsSUFBVSxhQUFNO0FBQzdCLFNBQUssTUFBTSxJQUFVLGVBQVEsU0FBVSxLQUFNO0FBQzdDLFNBQUssTUFBTSxNQUFNLEtBQUs7QUFFdEIsVUFBTSxJQUFJLEtBQUssT0FBTyxlQUFlLGVBQWUsT0FBTztBQUMzRCxVQUFNLElBQUksS0FBSyxPQUFPLGVBQWUsZ0JBQWdCLE9BQU87QUFDNUQsU0FBSyxTQUFTLElBQVUseUJBQWtCLElBQUksSUFBSSxHQUFHLEtBQUssR0FBRztBQUM3RCxTQUFLLE9BQU8sU0FBUyxRQUFRO0FBQzdCLFNBQUssTUFBTSxJQUFJLEtBQUssTUFBTTtBQUcxQixTQUFLLFlBQVksSUFBVSx1QkFBZ0IsVUFBVSxTQUFVLElBQUk7QUFDbkUsU0FBSyxNQUFNLElBQUksS0FBSyxTQUFTO0FBRTdCLFNBQUssV0FBVyxJQUFVLHdCQUFpQixVQUFVLElBQUk7QUFDekQsU0FBSyxTQUFTLFNBQVMsSUFBSSxJQUFJLElBQUksRUFBRTtBQUNyQyxTQUFLLFNBQVMsYUFBYTtBQUMzQixTQUFLLFNBQVMsT0FBTyxRQUFRLElBQUksTUFBTSxJQUFJO0FBQzNDLFNBQUssU0FBUyxPQUFPLE9BQU8sT0FBTztBQUNuQyxTQUFLLFNBQVMsT0FBTyxPQUFPLE1BQU07QUFDbEMsU0FBSyxTQUFTLE9BQU8sT0FBTyxPQUFPO0FBQ25DLFNBQUssU0FBUyxPQUFPLE9BQU8sUUFBUTtBQUNwQyxTQUFLLFNBQVMsT0FBTyxPQUFPLE1BQU07QUFDbEMsU0FBSyxTQUFTLE9BQU8sT0FBTyxTQUFTO0FBQ3JDLFNBQUssTUFBTSxJQUFJLEtBQUssUUFBUTtBQUM1QixTQUFLLE1BQU0sSUFBSSxLQUFLLFNBQVMsTUFBTTtBQUduQyxTQUFLLFdBQVcsSUFBSSxlQUFlLEtBQUssUUFBUTtBQUNoRCxTQUFLLFNBQVMsUUFBUSxJQUFJLFdBQVcsS0FBSyxPQUFPLEtBQUssTUFBTSxDQUFDO0FBQzdELFNBQUssWUFBWSxJQUFJLGdCQUFnQixJQUFVLGVBQVEsR0FBRyxDQUFDLEdBQUcsTUFBTSxNQUFNLElBQUk7QUFDOUUsU0FBSyxTQUFTLFFBQVEsS0FBSyxTQUFTO0FBQ3BDLFNBQUssU0FBUyxRQUFRLElBQUksV0FBVyxDQUFDO0FBRXRDLFNBQUssTUFBTSxJQUFJLGdCQUFnQixLQUFLLEtBQUs7QUFDekMsU0FBSyxXQUFXLElBQUksY0FBYztBQUNsQyxTQUFLLE1BQU0sSUFBSSxLQUFLLFNBQVMsS0FBSztBQUVsQyxTQUFLLEtBQUssSUFBSSxVQUFVLFFBQVE7QUFBQSxNQUM5QixTQUFTLE1BQU0sS0FBSyxVQUFVO0FBQUEsTUFDOUIsV0FBVyxNQUFNLEtBQUssVUFBVTtBQUFBLE1BQ2hDLGNBQWMsTUFBTSxLQUFLLFdBQVc7QUFBQSxNQUNwQyxpQkFBaUIsTUFBTSxLQUFLLGNBQWM7QUFBQSxNQUMxQyxjQUFjLE1BQU0sS0FBSyxNQUFNLFdBQVc7QUFBQSxNQUMxQyxZQUFZLE1BQU0sS0FBSyxlQUFlO0FBQUEsTUFDdEMsb0JBQW9CLENBQUMsUUFBUSxLQUFLLGlCQUFpQixHQUFHO0FBQUEsTUFDdEQsbUJBQW1CLE1BQU0sS0FBSyxnQkFBZ0I7QUFBQSxNQUM5QyxnQkFBZ0IsTUFBTSxLQUFLLGFBQWE7QUFBQSxJQUMxQyxDQUFDO0FBRUQsU0FBSyxXQUFXO0FBQ2hCLFNBQUssYUFBYTtBQUNsQixTQUFLLHFCQUFxQjtBQUFBLEVBQzVCO0FBQUEsRUFFQSxNQUFhLE9BQXNCO0FBQ2pDLFNBQUssbUJBQW1CO0FBQ3hCLFNBQUssc0JBQXNCO0FBQzNCLFNBQUssZUFBZSxLQUFLO0FBQ3pCLFNBQUssU0FBUyxPQUFPO0FBQ3JCLDBCQUFzQixDQUFDLE1BQU0sS0FBSyxLQUFLLENBQUMsQ0FBQztBQUV6QyxTQUFLLFVBQVUsTUFBTSxZQUFZO0FBQ2pDLFVBQU0sS0FBSyxTQUFTLFFBQVEsS0FBSyxRQUFRLEtBQUssSUFBSSxXQUFXO0FBQUEsRUFDL0Q7QUFBQSxFQUVRLHFCQUEyQjtBQUNqQyxVQUFNLEtBQUs7QUFDWCxVQUFNLEtBQUs7QUFDWCxTQUFLLFVBQVUsSUFBSSxJQUFJLGlCQUFpQixJQUFJLEVBQUUsSUFBSSxNQUFNLEVBQUU7QUFDMUQsU0FBSyxVQUFVLElBQUksR0FBRyxHQUFHLENBQUM7QUFFMUIsU0FBSyxNQUFNO0FBQ1gsU0FBSyxRQUFRO0FBQ2IsU0FBSyxhQUFhO0FBQ2xCLFNBQUssV0FBVztBQUFBLEVBQ2xCO0FBQUEsRUFFTyxZQUFrQjtBQUN2QixTQUFLLE1BQU0sZUFBZTtBQUMxQixTQUFLLFNBQVM7QUFDZCxTQUFLLFFBQVE7QUFDYixTQUFLLGFBQWE7QUFDbEIsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxhQUFhO0FBQ2xCLFNBQUssZ0JBQWdCO0FBQ3JCLFNBQUssYUFBYTtBQUNsQixTQUFLLGFBQWE7QUFDbEIsU0FBSyxjQUFjO0FBQ25CLFNBQUssaUJBQWlCO0FBQ3RCLFNBQUssc0JBQXNCO0FBQzNCLFNBQUssWUFBWSxNQUFNO0FBQ3ZCLFNBQUssU0FBUyxrQkFBa0I7QUFDaEMsU0FBSyxtQkFBbUI7QUFDeEIsU0FBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixTQUFLLEdBQUcsVUFBVSxpRkFBaUYsUUFBUSxHQUFHO0FBQzlHLFNBQUssa0JBQWtCO0FBQUEsRUFDekI7QUFBQSxFQUVPLGFBQW1CO0FBQ3hCLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxrQkFBa0IsS0FBSyxZQUFhO0FBQzFFLFNBQUssYUFBYSxDQUFDLEtBQUs7QUFDeEIsU0FBSyxNQUFNLFFBQVEsTUFBTTtBQUFBLEVBQzNCO0FBQUEsRUFFTyxnQkFBc0I7QUFDM0IsUUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLGVBQWdCO0FBQ3RELFNBQUssY0FBYyxDQUFDLEtBQUs7QUFDekIsUUFBSSxLQUFLLGVBQWUsU0FBUyxvQkFBb0I7QUFDbkQsZUFBUyxrQkFBa0I7QUFBQSxJQUM3QjtBQUNBLFNBQUssa0JBQWtCO0FBQUEsRUFDekI7QUFBQSxFQUVRLGVBQXFCO0FBQzNCLFNBQUssY0FBYztBQUNuQixTQUFLLGtCQUFrQjtBQUFBLEVBQ3pCO0FBQUEsRUFFUSxrQkFBd0I7QUFDOUIsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxrQkFBa0I7QUFBQSxFQUN6QjtBQUFBLEVBRVEsaUJBQXVCO0FBQzdCLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssa0JBQWtCLEtBQUssdUJBQXVCLEdBQUc7QUFDekc7QUFBQSxJQUNGO0FBQ0EsUUFBSSxDQUFDLEtBQUssY0FBZTtBQUV6QixRQUFJLEtBQUssY0FBYyxTQUFTLFFBQVE7QUFDdEMsV0FBSyxXQUFXLElBQUk7QUFDcEIsV0FBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixXQUFLLEdBQUcsVUFBVSxrRUFBa0UsUUFBUSxHQUFHO0FBQy9GO0FBQUEsSUFDRjtBQUVBLFFBQUksS0FBSyxjQUFjLFNBQVMsV0FBVztBQUN6QyxVQUFJLEtBQUssa0JBQWtCLEdBQUc7QUFDNUIsYUFBSyxzQkFBc0I7QUFBQSxNQUM3QixPQUFPO0FBQ0wsYUFBSyxHQUFHO0FBQUEsVUFDTiwyQkFBMkIsS0FBSyxnQkFBZ0IsQ0FBQyxnQkFBZ0IsS0FBSyxjQUFjLENBQUMsSUFBSSx5QkFBeUI7QUFBQSxVQUNsSDtBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBO0FBQUEsSUFDRjtBQUVBLFFBQUksS0FBSyxjQUFjLFNBQVMsWUFBWTtBQUMxQyxZQUFNLE9BQU8sS0FBSyxjQUFjO0FBQ2hDLFVBQUksS0FBSyxJQUFJLGdCQUFnQixDQUFDLEtBQUssWUFBWTtBQUM3QyxhQUFLLEdBQUc7QUFBQSxVQUNOO0FBQUEsVUFDQTtBQUFBLFVBQ0E7QUFBQSxRQUNGO0FBQ0E7QUFBQSxNQUNGO0FBQ0EsV0FBSyxlQUFlLElBQUk7QUFBQSxJQUMxQjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLGVBQWUsTUFBNEI7QUFDakQsU0FBSyxpQkFBaUI7QUFDdEIsU0FBSyxhQUFhO0FBQ2xCLFNBQUssTUFBTSxRQUFRLE1BQU07QUFDekIsUUFBSSxTQUFTLG9CQUFvQjtBQUMvQixlQUFTLGtCQUFrQjtBQUFBLElBQzdCO0FBQ0EsU0FBSyxrQkFBa0I7QUFBQSxFQUN6QjtBQUFBLEVBRU8saUJBQWlCLFFBQXlCO0FBQy9DLFFBQUksQ0FBQyxLQUFLLGVBQWdCLFFBQU87QUFDakMsVUFBTSxPQUFPLEtBQUs7QUFDbEIsVUFBTSxZQUFZLFdBQVcsS0FBSyxJQUFJO0FBQ3RDLFNBQUssaUJBQWlCO0FBRXRCLFFBQUksV0FBVztBQUNiLFdBQUssWUFBWTtBQUNqQixXQUFLLFlBQVksSUFBSSxLQUFLLElBQUksRUFBRTtBQUNoQyxXQUFLLFNBQVMsS0FBSyxJQUFJLFNBQVMsWUFBWSxNQUFNO0FBQ2xELFdBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsaUJBQVcsTUFBTSxLQUFLLE1BQU0sUUFBUSxTQUFTLEdBQUcsR0FBRztBQUNuRCxXQUFLLEdBQUcsZUFBZSxLQUFLLElBQUksRUFBRTtBQUVsQyxZQUFNLFNBQVMsS0FBSyxnQkFBZ0I7QUFDcEMsWUFBTSxTQUFTLEtBQUssY0FBYztBQUNsQyxVQUFJLEtBQUssSUFBSSxTQUFTLGFBQWEsV0FBVyxLQUFLLFNBQVMsMkJBQTJCO0FBQ3JGLGFBQUssR0FBRztBQUFBLFVBQ04sVUFBVSxLQUFLLElBQUksSUFBSTtBQUFBLFVBQ3ZCO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGLFdBQVcsS0FBSyxrQkFBa0IsS0FBSyxLQUFLLFNBQVMsTUFBTSxHQUFHO0FBQzVELGFBQUssR0FBRztBQUFBLFVBQ04sVUFBVSxLQUFLLElBQUksSUFBSTtBQUFBLFVBQ3ZCO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLEdBQUc7QUFBQSxVQUNOLFlBQVksS0FBSyxJQUFJLElBQUksMENBQTBDLEtBQUssSUFBSSxTQUFTLFlBQVksTUFBTSxHQUFHO0FBQUEsVUFDMUc7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLFNBQVMsTUFBTSxLQUFLLG9CQUFJLElBQUksQ0FBQyxHQUFHLEtBQUssUUFBUSxrQkFBa0IsR0FBRyxLQUFLLFdBQVcsQ0FBQyxDQUFDO0FBQzFGLFdBQUssUUFBUSxtQkFBbUI7QUFDaEMsV0FBSyxRQUFRLFlBQVksS0FBSyxJQUFJLEtBQUssUUFBUSxXQUFXLEtBQUssS0FBSztBQUNwRSxXQUFLLFlBQVksS0FBSyxPQUFPO0FBQUEsSUFDL0IsT0FBTztBQUNMLFdBQUssY0FBYztBQUNuQixXQUFLLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxRQUFRLEVBQUU7QUFDeEMsV0FBSyxNQUFNLFFBQVEsTUFBTTtBQUN6QixXQUFLLFNBQVMsaUJBQWlCLElBQUk7QUFDbkMsV0FBSyxHQUFHO0FBQUEsUUFDTix5QkFBeUIsTUFBTTtBQUFBLFFBQy9CO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsU0FBSyxrQkFBa0I7QUFDdkIsV0FBTztBQUFBLEVBQ1Q7QUFBQSxFQUVRLHdCQUE4QjtBQUNwQyxRQUFJLEtBQUssdUJBQXVCLEVBQUc7QUFDbkMsU0FBSyxzQkFBc0I7QUFDM0IsU0FBSyxNQUFNLFFBQVEsU0FBUztBQUM1QixTQUFLLEdBQUcsVUFBVSwrRUFBK0UsV0FBVyxHQUFHO0FBQy9HLFFBQUksU0FBUyxvQkFBb0I7QUFDL0IsZUFBUyxrQkFBa0I7QUFBQSxJQUM3QjtBQUNBLFNBQUssa0JBQWtCO0FBQUEsRUFDekI7QUFBQSxFQUVPLFdBQVcsU0FBeUI7QUFDekMsVUFBTSxPQUFPLFlBQVksU0FBWSxVQUFVLENBQUMsS0FBSztBQUNyRCxTQUFLLGFBQWE7QUFDbEIsU0FBSyxnQkFBZ0IsT0FBTyxnQkFBZ0I7QUFDNUMsUUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixXQUFLLE1BQU0sUUFBUSxLQUFLLGFBQWEsU0FBUyxPQUFPO0FBQUEsSUFDdkQ7QUFBQSxFQUNGO0FBQUEsRUFFUSxrQkFBMEI7QUFDaEMsV0FBTyxLQUFLLFNBQVMsVUFBVSxPQUFPLENBQUMsTUFBTSxFQUFFLElBQUksU0FBUyxhQUFhLEVBQUUsU0FBUyxFQUFFO0FBQUEsRUFDeEY7QUFBQSxFQUVRLGdCQUF3QjtBQUM5QixXQUFPLEtBQUssU0FBUyxVQUFVLE9BQU8sQ0FBQyxNQUFNLEVBQUUsSUFBSSxTQUFTLFdBQVcsRUFBRSxTQUFTLEVBQUU7QUFBQSxFQUN0RjtBQUFBLEVBRVEsb0JBQTZCO0FBQ25DLFdBQU8sS0FBSyxnQkFBZ0IsS0FBSyxLQUFLLEtBQUssY0FBYyxLQUFLO0FBQUEsRUFDaEU7QUFBQSxFQUVRLFdBQXNCO0FBQzVCLFFBQUksS0FBSyxnQkFBZ0IsSUFBSSxFQUFHLFFBQU87QUFDdkMsUUFBSSxDQUFDLEtBQUssa0JBQWtCLEVBQUcsUUFBTztBQUN0QyxXQUFPO0FBQUEsRUFDVDtBQUFBLEVBRVEsb0JBQTBCO0FBQ2hDLFFBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssa0JBQWtCLEtBQUssdUJBQXVCLEdBQUc7QUFDekcsdUJBQWlCLElBQUk7QUFDckI7QUFBQSxJQUNGO0FBQ0EscUJBQWlCO0FBQUEsTUFDZixNQUFNO0FBQUEsTUFDTixHQUFHLEVBQUUsT0FBTyxNQUFNLEtBQUssUUFBUTtBQUFBLE1BQy9CLEdBQUcsRUFBRSxPQUFPLFdBQVcsS0FBSyxPQUFPO0FBQUEsTUFDbkMsR0FBRyxFQUFFLE9BQU8sUUFBUSxLQUFLLE9BQU87QUFBQSxNQUNoQyxHQUFHLEVBQUUsT0FBTyxXQUFXLEtBQUssT0FBTztBQUFBLE1BQ25DLE1BQU0sQ0FBQyxJQUFZLE9BQWU7QUFDaEMsYUFBSyxPQUFPLEtBQUs7QUFDakIsYUFBSyxRQUFjLGlCQUFVLE1BQU0sS0FBSyxRQUFRLEtBQUssTUFBTyxPQUFPLElBQUk7QUFBQSxNQUN6RTtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFBQSxFQUVRLGFBQW1CO0FBQ3pCLFdBQU8saUJBQWlCLFVBQVUsTUFBTSxLQUFLLGFBQWEsQ0FBQztBQUMzRCxTQUFLLE9BQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdEQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUVELFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxLQUFLLElBQUksRUFBRSxJQUFJO0FBRXBCLFVBQUksRUFBRSxTQUFTLFVBQVUsQ0FBQyxFQUFFLFFBQVE7QUFDbEMsYUFBSyxXQUFXO0FBQUEsTUFDbEIsWUFBWSxFQUFFLFNBQVMsVUFBVSxFQUFFLFNBQVMsVUFBVSxDQUFDLEVBQUUsUUFBUTtBQUMvRCxVQUFFLGVBQWU7QUFDakIsYUFBSyxjQUFjO0FBQUEsTUFDckIsV0FBVyxFQUFFLFNBQVMsVUFBVSxDQUFDLEVBQUUsUUFBUTtBQUN6QyxhQUFLLGVBQWU7QUFBQSxNQUN0QixXQUFXLEVBQUUsU0FBUyxVQUFVO0FBQzlCLFlBQUksS0FBSyxlQUFnQixNQUFLLGdCQUFnQjtBQUFBLGlCQUNyQyxLQUFLLFlBQWEsTUFBSyxhQUFhO0FBQUEsTUFDL0M7QUFBQSxJQUNGLENBQUM7QUFFRCxXQUFPLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUN0QyxXQUFLLEtBQUssT0FBTyxFQUFFLElBQUk7QUFBQSxJQUN6QixDQUFDO0FBRUQsYUFBUyxpQkFBaUIscUJBQXFCLE1BQU07QUFDbkQsV0FBSyxnQkFBZ0IsU0FBUyx1QkFBdUIsS0FBSztBQUFBLElBQzVELENBQUM7QUFFRCxTQUFLLE9BQU8saUJBQWlCLGFBQWEsQ0FBQyxNQUFNO0FBQy9DLFdBQUssTUFBTSxlQUFlO0FBQzFCLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssZUFBZ0I7QUFFMUUsVUFBSSxFQUFFLFdBQVcsR0FBRztBQUNsQixhQUFLLFdBQVc7QUFDaEI7QUFBQSxNQUNGO0FBRUEsVUFBSSxFQUFFLFdBQVcsR0FBRztBQUNsQixZQUFJLEtBQUssaUJBQWlCLEtBQUssZUFBZTtBQUM1QyxlQUFLLGVBQWU7QUFDcEI7QUFBQSxRQUNGO0FBQ0EsYUFBSyxpQkFBaUI7QUFDdEIsYUFBSyxlQUFlLEVBQUU7QUFDdEIsYUFBSyxlQUFlLEVBQUU7QUFDdEIsWUFBSSxDQUFDLEtBQUssaUJBQWlCLEtBQUssT0FBTyxvQkFBb0I7QUFDekQsY0FBSTtBQUNGLGlCQUFLLE9BQU8sbUJBQW1CO0FBQUEsVUFDakMsUUFBUTtBQUFBLFVBRVI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0YsQ0FBQztBQUVELFNBQUssT0FBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU0sRUFBRSxlQUFlLENBQUM7QUFFckUsV0FBTyxpQkFBaUIsV0FBVyxNQUFNO0FBQ3ZDLFdBQUssaUJBQWlCO0FBQUEsSUFDeEIsQ0FBQztBQUVELFdBQU8saUJBQWlCLGFBQWEsQ0FBQyxNQUFNO0FBQzFDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxlQUFlLEtBQUssZUFBZ0I7QUFDMUUsVUFBSSxLQUFLLGVBQWU7QUFDdEIsYUFBSyxPQUFPLEVBQUUsWUFBWTtBQUMxQixhQUFLLFFBQWMsaUJBQVUsTUFBTSxLQUFLLFFBQVEsRUFBRSxZQUFZLE9BQVEsT0FBTyxJQUFJO0FBQUEsTUFDbkYsV0FBVyxLQUFLLGdCQUFnQjtBQUM5QixjQUFNLEtBQUssRUFBRSxVQUFVLEtBQUs7QUFDNUIsY0FBTSxLQUFLLEVBQUUsVUFBVSxLQUFLO0FBQzVCLGFBQUssZUFBZSxFQUFFO0FBQ3RCLGFBQUssZUFBZSxFQUFFO0FBQ3RCLGFBQUssT0FBTyxLQUFLO0FBQ2pCLGFBQUssUUFBYyxpQkFBVSxNQUFNLEtBQUssUUFBUSxLQUFLLE9BQVEsT0FBTyxJQUFJO0FBQUEsTUFDMUU7QUFBQSxJQUNGLENBQUM7QUFBQSxFQUNIO0FBQUEsRUFFUSxlQUFxQjtBQUMzQixVQUFNLFNBQVMsS0FBSyxPQUFPO0FBQzNCLFVBQU0sSUFBSSxLQUFLLElBQUksS0FBSyxRQUFRLGVBQWUsT0FBTyxVQUFVO0FBQ2hFLFVBQU0sSUFBSSxLQUFLLElBQUksS0FBSyxRQUFRLGdCQUFnQixPQUFPLFdBQVc7QUFDbEUsU0FBSyxPQUFPLFNBQVMsSUFBSTtBQUN6QixTQUFLLE9BQU8sdUJBQXVCO0FBQ25DLFNBQUssU0FBUyxRQUFRLEdBQUcsR0FBRyxLQUFLO0FBQ2pDLFNBQUssU0FBUyxRQUFRLEdBQUcsQ0FBQztBQUMxQixTQUFLLFVBQVUsUUFBUSxHQUFHLENBQUM7QUFBQSxFQUM3QjtBQUFBLEVBRVEsWUFBWSxJQUFnRTtBQUNsRixRQUFJLFFBQVE7QUFDWixRQUFJLFFBQVE7QUFDWixRQUFJLFdBQVc7QUFDZixRQUFJO0FBQ0YsWUFBTSxPQUFPLFVBQVUsY0FBYyxLQUFLLENBQUM7QUFDM0MsWUFBTSxNQUFNLEtBQUssQ0FBQztBQUNsQixVQUFJLENBQUMsSUFBSyxRQUFPLEVBQUUsT0FBTyxPQUFPLFNBQVM7QUFDMUMsWUFBTSxPQUFPO0FBQ2IsVUFBSSxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLElBQUksS0FBTSxTQUFRLElBQUksS0FBSyxDQUFDO0FBQ3pELFVBQUksS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLEtBQU0sU0FBUSxDQUFDLElBQUksS0FBSyxDQUFDO0FBQzFELFVBQUksS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLEtBQU0sTUFBSyxPQUFPLElBQUksS0FBSyxDQUFDLElBQUksS0FBSztBQUN0RSxVQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssQ0FBQyxLQUFLLENBQUMsSUFBSSxNQUFNO0FBQ3JDLGFBQUssUUFBYyxpQkFBVSxNQUFNLEtBQUssUUFBUSxJQUFJLEtBQUssQ0FBQyxJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxNQUNyRjtBQUNBLFVBQUksSUFBSSxRQUFRLENBQUMsR0FBRyxRQUFTLGFBQVk7QUFDekMsVUFBSSxJQUFJLFFBQVEsQ0FBQyxHQUFHLFFBQVMsYUFBWTtBQUFBLElBQzNDLFFBQVE7QUFBQSxJQUVSO0FBQ0EsV0FBTyxFQUFFLE9BQU8sT0FBTyxTQUFTO0FBQUEsRUFDbEM7QUFBQSxFQUVPLGVBQWUsSUFBa0I7QUFDdEMsU0FBSyxZQUFZO0FBQ2pCLFNBQUssU0FBUyxjQUFjLFVBQVUsS0FBSyxXQUFXLGFBQWEsS0FBSyxzQkFBc0I7QUFFOUYsUUFBSSxLQUFLLFdBQVcsU0FBUztBQUUzQixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssV0FBVyxJQUFJLElBQUk7QUFDaEQsV0FBSyxPQUFPLFNBQVMsSUFBSSxNQUFNLEtBQUssSUFBSSxLQUFLLFdBQVcsSUFBSSxJQUFJLEtBQUssS0FBSyxFQUFJO0FBQzlFLFdBQUssT0FBTyxPQUFPLElBQUksUUFBUSxLQUFLLEVBQUU7QUFDdEMsV0FBSyxJQUFJLE9BQU8sS0FBSyxVQUFVLElBQUksS0FBSyxPQUFPLFNBQVMsR0FBRyxLQUFLLE9BQU8sU0FBUyxHQUFHLENBQUM7QUFDcEYsV0FBSyxTQUFTLE9BQU8sS0FBSyxVQUFVLElBQUksR0FBRyxPQUFPLEdBQUcsQ0FBQztBQUN0RCxXQUFLLEdBQUcsS0FBSyxLQUFLLFlBQVksR0FBRyxLQUFLLGFBQWEsTUFBTSxNQUFNLElBQUksS0FBSyxNQUFNLFFBQVEsR0FBRyxJQUFJLEtBQUssUUFBUTtBQUMxRztBQUFBLElBQ0Y7QUFFQSxRQUFJLEtBQUssV0FBVyxjQUFjLEtBQUssUUFBUTtBQUM3QyxXQUFLLElBQUksT0FBTyxLQUFLLFVBQVUsSUFBSSxLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVU7QUFDdEYsV0FBSyxTQUFTLE9BQU8sS0FBSyxVQUFVLElBQUksS0FBSyxZQUFZLE9BQU8sR0FBRyxLQUFLLFdBQVcsYUFBYSxJQUFJLENBQUM7QUFDckcsVUFBSSxLQUFLLFdBQVcsWUFBWTtBQUM5QixjQUFNLE9BQU8sS0FBSyxTQUFTLGFBQWE7QUFDeEMsYUFBSyxPQUFPLFNBQVMsSUFBSSxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksR0FBSyxLQUFLLElBQUksRUFBRTtBQUMvRCxhQUFLLE9BQU8sT0FBTyxLQUFLLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDakQ7QUFDQSxXQUFLLEdBQUcsS0FBSyxLQUFLLFlBQVksR0FBRyxLQUFLLGFBQWEsTUFBTSxNQUFNLElBQUksS0FBSyxNQUFNLFFBQVEsR0FBRyxJQUFJLEtBQUssUUFBUTtBQUMxRztBQUFBLElBQ0Y7QUFHQSxTQUFLLGtCQUFrQjtBQUd2QixTQUFLLGlCQUFpQjtBQUN0QixRQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsV0FBSyxXQUFXLENBQUMsS0FBSyxVQUFVO0FBQUEsSUFDbEM7QUFDQSxVQUFNLGFBQWEsS0FBSyxhQUFhLElBQUk7QUFDekMsU0FBSyxhQUFtQixpQkFBVSxLQUFLLEtBQUssWUFBWSxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssR0FBRyxDQUFDO0FBR3pGLFFBQUksS0FBSyx1QkFBdUIsR0FBRztBQUNqQyxXQUFLLHVCQUF1QjtBQUM1QixZQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxzQkFBc0IsR0FBRztBQUN4RCxXQUFLLElBQUksT0FBTyxLQUFLLFVBQVUsSUFBSSxLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVU7QUFDdEYsV0FBSyxTQUFTLE9BQU8sS0FBSyxVQUFVLElBQUksS0FBSyxZQUFZLE9BQU8sR0FBRyxLQUFLO0FBQ3hFLFlBQU0sT0FBTyxLQUFLLFNBQVMsYUFBYTtBQUN4QyxXQUFLLFVBQVUsSUFBSSxLQUFLLEdBQUcsS0FBSyxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQy9DLFdBQUssT0FBTyxTQUFTLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEdBQUssS0FBSyxJQUFJLEVBQUU7QUFDL0QsV0FBSyxPQUFPLE9BQU8sS0FBSyxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssQ0FBQztBQUUvQyxVQUFJLFNBQVMsR0FBRztBQUNkLGFBQUssU0FBUztBQUNkLGFBQUssUUFBUSxZQUFZLEtBQUssSUFBSSxLQUFLLFFBQVEsV0FBVyxLQUFLLEtBQUs7QUFDcEUsWUFBSSxLQUFLLFFBQVEsb0JBQW9CLFFBQVEsS0FBSyxpQkFBaUIsS0FBSyxRQUFRLGlCQUFpQjtBQUMvRixlQUFLLFFBQVEsa0JBQWtCLEtBQUssTUFBTSxLQUFLLGNBQWM7QUFBQSxRQUMvRDtBQUNBLGFBQUssWUFBWSxLQUFLLE9BQU87QUFBQSxNQUMvQjtBQUNBLFdBQUssR0FBRyxLQUFLLEtBQUssWUFBWSxHQUFHLEtBQUssYUFBYSxNQUFNLE1BQU0sSUFBSSxLQUFLLE1BQU0sUUFBUSxHQUFHLElBQUksS0FBSyxRQUFRO0FBQzFHO0FBQUEsSUFDRjtBQUdBLFFBQUksQ0FBQyxLQUFLLGVBQWUsQ0FBQyxLQUFLLGdCQUFnQjtBQUM3QyxXQUFLLHFCQUFxQixFQUFFO0FBQUEsSUFDOUI7QUFHQSxVQUFNLGdCQUFnQixLQUFLO0FBQzNCLFNBQUssYUFBYSxLQUFLLFVBQVUsSUFBSSxjQUFjO0FBQ25ELFFBQUksS0FBSyxlQUFlLGVBQWU7QUFDckMsV0FBSyxNQUFNLFFBQVEsUUFBUTtBQUMzQixXQUFLLE1BQU0sUUFBUSxLQUFLLGFBQWEsZUFBZSxLQUFLLGFBQWEsU0FBUyxPQUFPO0FBQUEsSUFDeEY7QUFHQSxVQUFNLFlBQVksS0FBSyxhQUFhLEtBQUs7QUFDekMsUUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLE1BQU0sU0FBUyxJQUFJLE1BQU07QUFDaEQsV0FBSyxPQUFPLE1BQVksaUJBQVUsS0FBSyxLQUFLLE9BQU8sS0FBSyxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQ3ZGLFdBQUssT0FBTyx1QkFBdUI7QUFBQSxJQUNyQztBQUdBLFVBQU0sV0FBVyxJQUFVLGFBQU0sT0FBUTtBQUN6QyxVQUFNLFVBQVUsSUFBVSxhQUFNLE9BQVE7QUFDeEMsVUFBTSxRQUFRLElBQVUsYUFBTSxNQUFRO0FBQ3RDLFFBQUksS0FBSyxZQUFZO0FBQ25CLFdBQUssSUFBSSxNQUFNLEtBQUssT0FBTyxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztBQUM5QyxXQUFLLElBQUksVUFBZ0IsaUJBQVUsS0FBSyxLQUFLLElBQUksU0FBUyxPQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQUEsSUFDdEYsT0FBTztBQUNMLFlBQU0sU0FBUyxTQUFTLE1BQU0sRUFBRSxLQUFLLFNBQVMsS0FBSyxVQUFVO0FBQzdELFdBQUssSUFBSSxNQUFNLEtBQUssUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztBQUMvQyxXQUFLLElBQUksVUFBZ0IsaUJBQVUsS0FBSyxLQUFLLElBQUksU0FBUyxRQUFTLEtBQUssYUFBYSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQUEsSUFDbEg7QUFDQSxTQUFLLFNBQVMsWUFBWSxPQUFPLEtBQUssYUFBYTtBQUVuRCxTQUFLLGNBQWMsVUFBVSxPQUFPLFVBQVUsS0FBSyxVQUFVO0FBQzdELFNBQUssUUFBUSxVQUFVLE9BQU8sVUFBVSxLQUFLLGNBQWMsQ0FBQyxLQUFLLFVBQVU7QUFDM0UsU0FBSyxRQUFRLFVBQVUsT0FBTyxVQUFVLEtBQUssVUFBVTtBQUd2RCxTQUFLLFNBQVMsU0FBUyxJQUFJLEtBQUssVUFBVSxJQUFJLElBQUksSUFBSSxLQUFLLFVBQVUsSUFBSSxFQUFFO0FBQzNFLFNBQUssU0FBUyxPQUFPLFNBQVMsSUFBSSxLQUFLLFVBQVUsR0FBRyxHQUFHLEtBQUssVUFBVSxDQUFDO0FBRXZFLFNBQUssc0JBQXNCO0FBQzNCLFNBQUssSUFBSSxPQUFPLEtBQUssVUFBVSxJQUFJLEtBQUssVUFBVSxHQUFHLEtBQUssVUFBVSxHQUFHLEtBQUssVUFBVTtBQUN0RixTQUFLLFNBQVMsT0FBTyxLQUFLLFVBQVUsSUFBSSxLQUFLLFlBQVksS0FBSyxZQUFZLEtBQUssU0FBUyxHQUFHLENBQUM7QUFDNUYsU0FBSyx3QkFBd0I7QUFFN0IsVUFBTSxhQUFhLEtBQUssY0FBYztBQUN0QyxVQUFNLFVBQVUsS0FBSyxlQUFlO0FBRXBDLFNBQUssR0FBRztBQUFBLE1BQ04sS0FBSyxZQUFZO0FBQUEsTUFDakIsS0FBSztBQUFBLE1BQ0wsS0FBSztBQUFBLE1BQ0w7QUFBQSxNQUNBO0FBQUEsTUFDQSxLQUFLLE1BQU0sUUFBUTtBQUFBLE1BQ25CO0FBQUEsTUFDQSxLQUFLO0FBQUEsSUFDUDtBQUFBLEVBQ0Y7QUFBQSxFQUVRLHFCQUFxQixJQUFrQjtBQUM3QyxVQUFNLEtBQUssS0FBSyxZQUFZLEVBQUU7QUFDOUIsUUFBSSxXQUFXLEdBQUc7QUFDbEIsUUFBSSxjQUFjLEdBQUc7QUFDckIsUUFBSSxZQUFZLEdBQUc7QUFFbkIsUUFBSSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLElBQUksU0FBUyxFQUFHLGFBQVk7QUFDbkUsUUFBSSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLElBQUksV0FBVyxFQUFHLGFBQVk7QUFDckUsUUFBSSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssS0FBSyxLQUFLLElBQUksWUFBWSxFQUFHLGdCQUFlO0FBQ3pFLFFBQUksS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLEtBQUssS0FBSyxJQUFJLFdBQVcsRUFBRyxnQkFBZTtBQUN4RSxRQUFJLEtBQUssS0FBSyxJQUFJLE9BQU8sRUFBRyxjQUFhO0FBQ3pDLFFBQUksS0FBSyxLQUFLLElBQUksV0FBVyxLQUFLLEtBQUssS0FBSyxJQUFJLFlBQVksS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLEVBQUcsY0FBYTtBQUVyRyxVQUFNLFVBQVUsSUFBVSxlQUFRLENBQUMsS0FBSyxJQUFJLEtBQUssR0FBRyxHQUFHLEdBQUcsQ0FBQyxLQUFLLElBQUksS0FBSyxHQUFHLENBQUM7QUFDN0UsVUFBTSxRQUFRLElBQVUsZUFBUSxLQUFLLElBQUksS0FBSyxHQUFHLEdBQUcsR0FBRyxDQUFDLEtBQUssSUFBSSxLQUFLLEdBQUcsQ0FBQztBQUMxRSxVQUFNLFVBQVUsSUFBVSxlQUFRLEVBQy9CLGdCQUFnQixTQUFTLFFBQVEsRUFDakMsZ0JBQWdCLE9BQU8sV0FBVztBQUNyQyxRQUFJLFFBQVEsU0FBUyxJQUFJLEVBQUcsU0FBUSxVQUFVO0FBRTlDLFVBQU0sU0FBUyxpQkFBaUIsS0FBSyxVQUFVLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDbEUsVUFBTSxjQUFjLFNBQVMsY0FBYztBQUUzQyxRQUFJLGVBQWUsS0FBSyxVQUFVLElBQUksY0FBYyxNQUFNO0FBRXhELFlBQU0sWUFBWTtBQUNsQixXQUFLLFVBQVUsSUFBVSxpQkFBVSxLQUFLLEtBQUssVUFBVSxHQUFHLFFBQVEsSUFBSSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQ3BHLFdBQUssVUFBVSxJQUFVLGlCQUFVLEtBQUssS0FBSyxVQUFVLEdBQUcsUUFBUSxJQUFJLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxDQUFDLENBQUM7QUFFcEcsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxXQUFXO0FBQ3BELFlBQU0sV0FBVyxZQUFZLE1BQU07QUFDbkMsV0FBSyxVQUFVLElBQVUsaUJBQVUsS0FBSyxLQUFLLFVBQVUsR0FBRyxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQ3ZGLFdBQUssVUFBVSxnQkFBZ0IsS0FBSyxXQUFXLEVBQUU7QUFHakQsV0FBSyxVQUFVLElBQVUsaUJBQVUsTUFBTSxLQUFLLFVBQVUsR0FBRyxTQUFTLE1BQU0sY0FBYyxHQUFHO0FBQUEsSUFDN0YsT0FBTztBQUVMLFlBQU0sWUFBWTtBQUNsQixXQUFLLFVBQVUsSUFBVSxpQkFBVSxLQUFLLEtBQUssVUFBVSxHQUFHLFFBQVEsSUFBSSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQ3JHLFdBQUssVUFBVSxJQUFVLGlCQUFVLEtBQUssS0FBSyxVQUFVLEdBQUcsUUFBUSxJQUFJLFdBQVcsS0FBSyxJQUFJLEdBQUcsS0FBSyxFQUFFLENBQUM7QUFDckcsVUFBSSxLQUFLLFlBQVksWUFBWSxHQUFHO0FBQ2xDLGFBQUssVUFBVSxJQUFJO0FBQ25CLGFBQUssV0FBVztBQUFBLE1BQ2xCO0FBQ0EsV0FBSyxVQUFVLEtBQUssT0FBTztBQUMzQixXQUFLLFVBQVUsZ0JBQWdCLEtBQUssV0FBVyxFQUFFO0FBRWpELFlBQU0sV0FBVyxpQkFBaUIsS0FBSyxVQUFVLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDcEUsVUFBSSxLQUFLLFVBQVUsS0FBSyxXQUFXLE1BQU07QUFDdkMsYUFBSyxVQUFVLElBQUksV0FBVztBQUM5QixhQUFLLFVBQVUsSUFBSTtBQUNuQixhQUFLLFdBQVc7QUFBQSxNQUNsQjtBQUFBLElBQ0Y7QUFHQSxTQUFLLFVBQVUsSUFBVSxpQkFBVSxNQUFNLEtBQUssVUFBVSxHQUFHLEtBQUssRUFBRTtBQUNsRSxTQUFLLFVBQVUsSUFBVSxpQkFBVSxNQUFNLEtBQUssVUFBVSxHQUFHLEtBQUssRUFBRTtBQUFBLEVBQ3BFO0FBQUEsRUFFUSx3QkFBOEI7QUFDcEMsU0FBSyxPQUFPLFNBQVMsS0FBSyxLQUFLLFNBQVM7QUFDeEMsU0FBSyxPQUFPLFNBQVMsSUFBSSxLQUFLLE9BQU8sS0FBSyxLQUFLLEdBQUcsS0FBSztBQUFBLEVBQ3pEO0FBQUEsRUFFUSwwQkFBZ0M7QUFDdEMsVUFBTSxRQUFRLEtBQUssYUFBYSxNQUFNO0FBQ3RDLFFBQUksV0FBMEQ7QUFFOUQsZUFBVyxLQUFLLEtBQUssU0FBUyxXQUFXO0FBQ3ZDLFVBQUksRUFBRSxVQUFXO0FBQ2pCLFlBQU0sSUFBSSxLQUFLLE1BQU0sRUFBRSxJQUFJLEtBQUssVUFBVSxHQUFHLEVBQUUsSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUNuRSxVQUFJLEtBQUssVUFBVSxDQUFDLFlBQVksSUFBSSxTQUFTLE9BQU87QUFDbEQsbUJBQVcsRUFBRSxNQUFNLEdBQUcsTUFBTSxFQUFFO0FBQUEsTUFDaEM7QUFBQSxJQUNGO0FBRUEsVUFBTSxXQUFXLEtBQUssTUFBTSxjQUFjLElBQUksS0FBSyxVQUFVLEdBQUcsY0FBYyxJQUFJLEtBQUssVUFBVSxDQUFDO0FBQ2xHLFVBQU0sY0FBYyxLQUFLLE1BQU0sWUFBWSxJQUFJLEtBQUssVUFBVSxHQUFHLFlBQVksSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUVqRyxRQUFJLGVBQWUsT0FBTyxLQUFLLGtCQUFrQixHQUFHO0FBQ2xELFdBQUssZ0JBQWdCLEVBQUUsTUFBTSxXQUFXLE1BQU0sWUFBWTtBQUFBLElBQzVELFdBQVcsVUFBVTtBQUNuQixXQUFLLGdCQUFnQixFQUFFLE1BQU0sWUFBWSxNQUFNLFNBQVMsTUFBTSxNQUFNLFNBQVMsS0FBSztBQUFBLElBQ3BGLFdBQVcsWUFBWSxLQUFLO0FBQzFCLFdBQUssZ0JBQWdCLEVBQUUsTUFBTSxRQUFRLE1BQU0sU0FBUztBQUFBLElBQ3RELFdBQVcsZUFBZSxLQUFLO0FBQzdCLFdBQUssZ0JBQWdCLEVBQUUsTUFBTSxXQUFXLE1BQU0sWUFBWTtBQUFBLElBQzVELE9BQU87QUFDTCxXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsRUFDRjtBQUFBLEVBRVEsZ0JBQW9GO0FBQzFGLFFBQUksQ0FBQyxLQUFLLGNBQWUsUUFBTztBQUNoQyxRQUFJLEtBQUssY0FBYyxTQUFTLFFBQVE7QUFDdEMsYUFBTztBQUFBLFFBQ0wsTUFBTTtBQUFBLFFBQ04sWUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLE1BQ2Y7QUFBQSxJQUNGO0FBQ0EsUUFBSSxLQUFLLGNBQWMsU0FBUyxXQUFXO0FBQ3pDLGFBQU8sS0FBSyxrQkFBa0IsSUFDMUIsRUFBRSxNQUFNLHNEQUFzRCxZQUFZLE9BQU8sYUFBYSxLQUFLLElBQ25HO0FBQUEsUUFDRSxNQUFNLG1DQUFtQyxLQUFLLGdCQUFnQixDQUFDLGdCQUFnQixLQUFLLGNBQWMsQ0FBQyxJQUFJLHlCQUF5QjtBQUFBLFFBQ2hJLFlBQVk7QUFBQSxRQUNaLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDTjtBQUNBLFVBQU0sT0FBTyxLQUFLLGNBQWM7QUFDaEMsUUFBSSxLQUFLLElBQUksZ0JBQWdCLENBQUMsS0FBSyxZQUFZO0FBQzdDLGFBQU87QUFBQSxRQUNMLE1BQU07QUFBQSxRQUNOLFlBQVk7QUFBQSxRQUNaLGFBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUNBLFdBQU87QUFBQSxNQUNMLE1BQ0UsS0FBSyxJQUFJLFNBQVMsWUFDZCxvREFDQTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLElBQ2Y7QUFBQSxFQUNGO0FBQUEsRUFFUSxpQkFBeUI7QUFDL0IsVUFBTSxRQUFRLEtBQUssU0FBUztBQUM1QixRQUFJLFVBQVUsR0FBRztBQUNmLFlBQU0sT0FBTyxLQUFLLE1BQU0sS0FBSyxNQUFNLFlBQVksSUFBSSxLQUFLLFVBQVUsR0FBRyxZQUFZLElBQUksS0FBSyxVQUFVLENBQUMsQ0FBQztBQUN0RyxhQUFPLDhDQUE4QyxJQUFJO0FBQUEsSUFDM0Q7QUFDQSxVQUFNLGFBQWEsVUFBVSxJQUFJLFlBQVk7QUFDN0MsUUFBSSxPQUE4QjtBQUNsQyxRQUFJLFdBQVc7QUFDZixlQUFXLEtBQUssS0FBSyxTQUFTLFdBQVc7QUFDdkMsVUFBSSxFQUFFLGFBQWEsRUFBRSxJQUFJLFNBQVMsV0FBWTtBQUM5QyxVQUFJLEVBQUUsSUFBSSxnQkFBZ0IsQ0FBQyxLQUFLLFdBQVk7QUFDNUMsWUFBTSxJQUFJLEtBQUssTUFBTSxFQUFFLElBQUksS0FBSyxVQUFVLEdBQUcsRUFBRSxJQUFJLEtBQUssVUFBVSxDQUFDO0FBQ25FLFVBQUksSUFBSSxVQUFVO0FBQ2hCLG1CQUFXO0FBQ1gsZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBQ0EsUUFBSSxDQUFDLE1BQU07QUFDVCxhQUFPO0FBQUEsSUFDVDtBQUNBLFVBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxVQUFVO0FBQ25DLFVBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxVQUFVO0FBQ25DLFVBQU0sTUFBTSxHQUFHLEtBQUssSUFBSSxZQUFZLEtBQUssS0FBSyxZQUFZLEVBQUUsR0FBRyxLQUFLLElBQUksU0FBUyxLQUFLLEtBQUssU0FBUyxFQUFFLEdBQUcsS0FBSyxLQUFLO0FBQ25ILFdBQU8sV0FBVyxlQUFlLFlBQVksWUFBWSxPQUFPLEtBQUssS0FBSyxNQUFNLFFBQVEsQ0FBQyxNQUFNLEdBQUc7QUFBQSxFQUNwRztBQUFBLEVBRVEsY0FBaUM7QUFDdkMsV0FBTztBQUFBLE1BQ0wsUUFBUSxLQUFLO0FBQUEsTUFDYixPQUFPLEtBQUs7QUFBQSxNQUNaLE9BQU87QUFBQSxNQUNQLE9BQU8sS0FBSyxTQUFTO0FBQUEsTUFDckIsY0FBYyxLQUFLLGdCQUFnQjtBQUFBLE1BQ25DLGNBQWM7QUFBQSxNQUNkLGFBQWEsS0FBSyxjQUFjO0FBQUEsTUFDaEMsZ0JBQWdCO0FBQUEsTUFDaEIsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCLEtBQUssa0JBQWtCO0FBQUEsTUFDeEMsWUFBWSxLQUFLO0FBQUEsTUFDakIsZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGFBQWE7QUFBQSxNQUM3QyxZQUFZLEtBQUs7QUFBQSxNQUNqQixhQUFhLEtBQUs7QUFBQSxNQUNsQixjQUFjLEtBQUssaUJBQWlCLEtBQUssZUFBZSxNQUFNO0FBQUEsTUFDOUQsWUFBWSxLQUFLO0FBQUEsTUFDakIsZUFBZSxLQUFLO0FBQUEsTUFDcEIsZ0JBQWdCLEtBQUssTUFBTSxLQUFLLGlCQUFpQixFQUFFLElBQUk7QUFBQSxNQUN2RCxZQUFZLEtBQUs7QUFBQSxNQUNqQixRQUFRO0FBQUEsUUFDTixHQUFHLEtBQUssTUFBTSxLQUFLLFVBQVUsSUFBSSxHQUFHLElBQUk7QUFBQSxRQUN4QyxHQUFHLEtBQUssTUFBTSxLQUFLLFVBQVUsSUFBSSxHQUFHLElBQUk7QUFBQSxRQUN4QyxHQUFHLEtBQUssTUFBTSxLQUFLLFVBQVUsSUFBSSxHQUFHLElBQUk7QUFBQSxRQUN4QyxLQUFLLEtBQUssTUFBTSxLQUFLLE1BQU0sR0FBRyxJQUFJO0FBQUEsUUFDbEMsT0FBTyxLQUFLLE1BQU0sS0FBSyxRQUFRLEdBQUcsSUFBSTtBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFBQSxFQUVRLEtBQUssS0FBbUI7QUFDOUIsMEJBQXNCLENBQUMsTUFBTSxLQUFLLEtBQUssQ0FBQyxDQUFDO0FBQ3pDLFNBQUssTUFBTSxPQUFPLEdBQUc7QUFDckIsVUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFPLEtBQUssTUFBTSxTQUFTLENBQUMsQ0FBQztBQUNoRSxTQUFLLGVBQWUsRUFBRTtBQUN0QixTQUFLLFNBQVMsT0FBTztBQUFBLEVBQ3ZCO0FBQUEsRUFFUSx1QkFBNkI7QUFDbkMsVUFBTSxPQUFPO0FBQ2IsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sS0FBSyxZQUFZO0FBQUEsTUFDMUI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3hELGNBQU0sU0FBUyxVQUFVO0FBQ3pCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixlQUFLLGVBQWUsS0FBSyxJQUFJLE1BQU0sTUFBTSxDQUFDO0FBQUEsUUFDNUM7QUFDQSxhQUFLLFNBQVMsT0FBTztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxTQUFTO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsYUFBSyxXQUFXO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGFBQUssY0FBYztBQUFBLE1BQ3JCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsYUFBSyxXQUFXO0FBQUEsTUFDbEI7QUFBQSxNQUNBLHlCQUF5QjtBQUN2QixjQUFNLFFBQVEsS0FBSyxTQUFTO0FBQzVCLFlBQUksVUFBVSxHQUFHO0FBQ2YsZUFBSyxVQUFVLElBQUksWUFBWSxJQUFJLEdBQUcsWUFBWSxJQUFJLE1BQU0sWUFBWSxJQUFJLENBQUM7QUFDN0UsZUFBSyxNQUFNO0FBQ1gsZUFBSyx3QkFBd0I7QUFDN0IsaUJBQU87QUFBQSxRQUNUO0FBQ0EsY0FBTSxTQUFTLFVBQVUsSUFBSSxZQUFZO0FBQ3pDLGNBQU0sU0FBUyxLQUFLLFNBQVMsVUFBVTtBQUFBLFVBQ3JDLENBQUMsTUFBTSxDQUFDLEVBQUUsYUFBYSxFQUFFLElBQUksU0FBUyxXQUFXLENBQUMsRUFBRSxJQUFJLGdCQUFnQixLQUFLO0FBQUEsUUFDL0U7QUFDQSxZQUFJLENBQUMsT0FBUSxRQUFPO0FBQ3BCLGNBQU0sSUFBSSxpQkFBaUIsT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUM3QyxhQUFLLFVBQVUsSUFBSSxPQUFPLEdBQUcsT0FBTyxJQUFJLFNBQVMsWUFBWSxLQUFLLElBQUksTUFBTSxJQUFJLENBQUcsSUFBSSxJQUFJLE1BQU0sT0FBTyxJQUFJLENBQUc7QUFDL0csYUFBSyxNQUFNLEtBQUs7QUFDaEIsYUFBSyx3QkFBd0I7QUFDN0IsZUFBTyxPQUFPO0FBQUEsTUFDaEI7QUFBQSxNQUNBLGlCQUFpQjtBQUNmLGFBQUssd0JBQXdCO0FBQzdCLGFBQUssZUFBZTtBQUNwQixlQUFPLEtBQUssbUJBQW1CO0FBQUEsTUFDakM7QUFBQSxNQUNBLGlCQUFpQixRQUFnQjtBQUMvQixlQUFPLEtBQUssaUJBQWlCLE1BQU07QUFBQSxNQUNyQztBQUFBLElBQ0Y7QUFDQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUNGOzs7QVFuMkJBLGVBQWUsWUFBMkI7QUFDeEMsTUFBSTtBQUNGLFVBQU0sU0FBUyxNQUFNO0FBQUEsRUFDdkIsUUFBUTtBQUFBLEVBRVI7QUFFQSxRQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsUUFBTSxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQ2hELE1BQUksQ0FBQyxVQUFVLENBQUMsUUFBUTtBQUN0QixVQUFNLElBQUksTUFBTSxrQ0FBa0M7QUFBQSxFQUNwRDtBQUVBLFFBQU0sT0FBTyxJQUFJLFlBQVksUUFBUSxNQUFNO0FBQzNDLFFBQU0sS0FBSyxLQUFLO0FBQ2xCO0FBRUEsS0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJIb3dsZXJHbG9iYWwiLCAiSG93bGVyIiwgImUiLCAiaSIsICJIb3dsIiwgIlNvdW5kIiwgIlRIUkVFIiwgIlRIUkVFIl0KfQo=
