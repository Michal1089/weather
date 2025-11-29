document.getElementById("toggleDark").addEventListener("click", ()=>document.body.classList.toggle("dark"));

function unicodeIcon(code){
    const map={0:"&#9728;",1:"&#127780;",2:"&#9925;",3:"&#9729;",45:"&#127787;",48:"&#127787;",51:"&#127782;",61:"&#127783;",71:"&#10052;",95:"&#9889;"};
    return map[code]||"&#9728;";
}

async function getCoordinates(city){
    const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pl`;
    const res=await fetch(url);
    const data=await res.json();
    if(data.results && data.results.length>0) return {lat:data.results[0].latitude, lon:data.results[0].longitude, name:data.results[0].name};
    else {alert("Nie znaleziono miasta"); return null;}
}

function getWeather(lat, lon, name="Twoja lokalizacja"){
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,apparent_temperature,relativehumidity_2m,windspeed_10m,winddirection_10m,precipitation_probability,pressure_msl&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
    fetch(url).then(r=>r.json()).then(data=>{
        showCurrentWeather(data,name);
        showForecast(data);
        drawWeeklyChart(data);
        drawHourlyChart(data);
        window.scrollTo({ top:0, behavior:'smooth' });
    });
}

function showCurrentWeather(data,name){
    const w=data.current_weather;
    const humidity=data.hourly.relativehumidity_2m[0];
    const apparent=data.hourly.apparent_temperature[0];
    const windDir=data.hourly.winddirection_10m[0];
    const windSpeed=data.hourly.windspeed_10m[0];
    const pressure=data.hourly.pressure_msl?data.hourly.pressure_msl[0].toFixed(0):'–';
    const html=`<h2>${unicodeIcon(w.weathercode)} Aktualnie w ${name}</h2>
        <p>🌡️ Temperatura: <b>${w.temperature}°C</b> (odczuwalna: ${apparent}°C)</p>
        <p>💨 Wiatr: <b>${windSpeed} km/h</b> kierunek: ${windDir}°</p>
        <p>💧 Wilgotność: <b>${humidity}%</b></p>
        <p>🌡️ Ciśnienie: <b>${pressure} hPa</b></p>`;
    document.getElementById("currentWeather").innerHTML=html;
}

function showForecast(data){
    const days=data.daily.time;
    let out="<h3></h3>";
    for(let i=0;i<7;i++){
        out+=`<div class="day" style="animation-delay:${i*0.1}s">${unicodeIcon(data.daily.weathercode[i])} <b>${days[i]}</b><br>🌞 Dzień: ${data.daily.temperature_2m_max[i]}°C 🌙 Noc: ${data.daily.temperature_2m_min[i]}°C</div>`;
    }
    document.getElementById("forecast").innerHTML=out;
}

function drawWeeklyChart(data){
    const canvas=document.getElementById("chartWeekly");
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const dayTemp=data.daily.temperature_2m_max;
    const nightTemp=data.daily.temperature_2m_min;
    const daysISO=data.daily.time;
    const days=daysISO.map(d=>{const date=new Date(d); return ["Nd","Pon","Wt","Śr","Czw","Pt","Sb"][date.getDay()];});
    const allTemps=dayTemp.concat(nightTemp);
    const minTemp=Math.floor(Math.min(...allTemps)/2)*2;
    const maxTemp=Math.ceil(Math.max(...allTemps)/2)*2;
    const chartHeight=250;
    const chartBottom=30+chartHeight;
    const pointsDay=[];
    const pointsNight=[];
    for(let i=0;i<7;i++){
        const x=50+i*90;
        const yDay=chartBottom-(dayTemp[i]-minTemp)*(chartHeight/(maxTemp-minTemp));
        const yNight=chartBottom-(nightTemp[i]-minTemp)*(chartHeight/(maxTemp-minTemp));
        pointsDay.push({x,y:yDay,temp:dayTemp[i],day:days[i]});
        pointsNight.push({x,y:yNight,temp:nightTemp[i],day:days[i]});
    }
    ctx.fillStyle="#000";
    ctx.font="12px Arial";
    for(let t=minTemp;t<=maxTemp;t+=2){
        const y=chartBottom-(t-minTemp)*(chartHeight/(maxTemp-minTemp));
        ctx.fillText(t+"°C",5,y+4);
        ctx.beginPath();
        ctx.moveTo(30,y);
        ctx.lineTo(canvas.width-10,y);
        ctx.strokeStyle="#eee";
        ctx.stroke();
    }
    ctx.strokeStyle="red";
    ctx.fillStyle="red";
    ctx.beginPath();
    pointsDay.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
    ctx.stroke();
    pointsDay.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,4,0,2*Math.PI);ctx.fill();});
    ctx.strokeStyle="blue";
    ctx.fillStyle="blue";
    ctx.beginPath();
    pointsNight.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
    ctx.stroke();
    pointsNight.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,4,0,2*Math.PI);ctx.fill();});
    ctx.fillStyle="#000";
    ctx.font="12px Arial";
    pointsDay.forEach(p=>{ctx.fillText(p.day,p.x-10,chartBottom+20);});
    ctx.fillStyle="red";
    ctx.fillText("Temperatura w dzień",canvas.width-160,20);
    ctx.fillStyle="blue";
    ctx.fillText("Temperatura w nocy",canvas.width-160,35);
    canvas.onmousemove=function(e){
        const rect=canvas.getBoundingClientRect();
        const mx=e.clientX-rect.left;
        const my=e.clientY-rect.top;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        drawWeeklyChart(data);
        [...pointsDay,...pointsNight].forEach(p=>{
            if(Math.abs(mx-p.x)<10 && Math.abs(my-p.y)<15){
                ctx.fillStyle="black";
                ctx.fillRect(mx+5,my-25,100,20);
                ctx.fillStyle="white";
                ctx.fillText(p.temp+"°C",mx+8,my-10);
            }
        });
    };
    canvas.onmouseleave=function(){canvas.onmousemove=null;drawWeeklyChart(data);};
}

function drawHourlyChart(data){
    const canvas=document.getElementById("chartHourly");
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const temps=data.hourly.temperature_2m.slice(0,24);
    const precip=data.hourly.precipitation_probability.slice(0,24);
    const maxTemp=Math.max(...temps)+2;
    const minTemp=Math.min(...temps)-2;
    const points=[];
    for(let i=0;i<temps.length;i++){
        const x=50+i*28;
        const yTemp=200-(temps[i]-minTemp)*(200/(maxTemp-minTemp));
        const yPrecip=200-(precip[i]/100)*200;
        points.push({x,yTemp,yPrecip,temp:temps[i],precip:precip[i],hour:i});
    }
    ctx.fillStyle="#000";
    ctx.font="12px Arial";
    for(let t=minTemp;t<=maxTemp;t+=2){
        const y=200-(t-minTemp)*(200/(maxTemp-minTemp));
        ctx.fillText(t+"°C",5,y);
        ctx.beginPath();
        ctx.moveTo(30,y);
        ctx.lineTo(canvas.width-10,y);
        ctx.strokeStyle="#ddd";
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(points[0].x,200);
    for(let i=0;i<points.length;i++){ctx.lineTo(points[i].x,points[i].yPrecip);}
    ctx.lineTo(points[points.length-1].x,200);
    ctx.closePath();
    ctx.fillStyle="rgba(0,123,255,0.3)";
    ctx.fill();
    ctx.strokeStyle="orange";
    ctx.fillStyle="orange";
    ctx.beginPath();
    points.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.yTemp):ctx.lineTo(p.x,p.yTemp));
    ctx.stroke();
    points.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.yTemp,4,0,2*Math.PI);ctx.fill();});
    ctx.fillStyle="#000";
    ctx.font="12px Arial";
    points.forEach(p=>{ctx.fillText(p.hour+"h",p.x-5,220);});
    ctx.fillStyle="orange";
    ctx.fillText("🌡️ Temperatura",canvas.width-160,20);
    ctx.fillStyle="blue";
    ctx.fillText("💧 Prawd. opadów",canvas.width-160,35);
    canvas.onmousemove=function(e){
        const rect=canvas.getBoundingClientRect();
        const mx=e.clientX-rect.left;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        drawHourlyChart(data);
        points.forEach(p=>{
            if(Math.abs(mx-p.x)<10){
                ctx.fillStyle="black";
                ctx.fillRect(mx+5,200-50,90,25);
                ctx.fillStyle="white";
                ctx.fillText(`${p.temp}°C 💧 ${p.precip}%`,mx+8,200-35);
            }
        });
    };
    canvas.onmouseleave=function(){canvas.onmousemove=null;drawHourlyChart(data);};
}

document.getElementById("setLocation").addEventListener("click",async ()=>{
    const city=document.getElementById("cityName").value;
    if(city.trim()!==""){
        const coords=await getCoordinates(city);
        if(coords) getWeather(coords.lat,coords.lon,coords.name);
    } else alert("Wpisz nazwę miasta");
});

function init(){
    const fallback={lat:50.061,lon:19.937};
    if(navigator.geolocation){
        navigator.geolocation.getCurrentPosition(p=>getWeather(p.coords.latitude,p.coords.longitude,"Twoja lokalizacja"),
        ()=>getWeather(fallback.lat,fallback.lon,"Kraków"));
    }else getWeather(fallback.lat,fallback.lon,"Kraków");
}
init();
setInterval(init,300000);
