/* Job search and career tools carousel, matching the Trust and safety strip.
   Cards are links, so the duplicated loop group is hidden from assistive
   technology and removed from the tab order. */
(function(){
"use strict";
var grid=document.querySelector("#roadmap-tools .toolGrid");
if(!grid||grid.closest(".toolsCarousel"))return;
var cards=Array.prototype.slice.call(grid.children);
if(!cards.length)return;
var carousel=document.createElement("div");carousel.className="toolsCarousel";carousel.tabIndex=0;carousel.setAttribute("aria-label","Job search and career tools");
var track=document.createElement("div");track.className="toolsTrack";
var group=document.createElement("div");group.className="toolsGroup";
cards.forEach(function(card){group.appendChild(card)});
var clone=group.cloneNode(true);clone.setAttribute("aria-hidden","true");
clone.querySelectorAll("a").forEach(function(a){a.tabIndex=-1});
track.appendChild(group);track.appendChild(clone);carousel.appendChild(track);
grid.replaceWith(carousel);
})();
