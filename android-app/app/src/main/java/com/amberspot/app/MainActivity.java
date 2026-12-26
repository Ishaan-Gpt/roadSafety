package com.amberspot.app;
import android.app.Activity;import android.content.Context;import android.graphics.*;import android.hardware.*;import android.os.Bundle;import android.view.View;import android.widget.*;
import java.util.*;
public class MainActivity extends Activity implements SensorEventListener{
 TextView status,body;int bumps=0,reports=0;long last=0;String role="Customer";MapView map;
 static class MapView extends View{MapView(Context c){super(c);}protected void onDraw(Canvas cv){super.onDraw(cv);Paint p=new Paint();p.setColor(Color.rgb(30,30,40));cv.drawRect(0,0,getWidth(),getHeight(),p);p.setStrokeWidth(6);p.setColor(Color.GRAY);cv.drawLine(20,getHeight()-20,getWidth()-20,20,p);String[]l={"BAD ROAD","TRAFFIC","ACCIDENT","DEATH: dark+divider"};int[]col={Color.YELLOW,Color.CYAN,Color.rgb(255,140,0),Color.RED};float[][]xy={{.2f,.75f},{.45f,.55f},{.7f,.35f},{.88f,.18f}};p.setTextSize(30);for(int i=0;i<4;i++){p.setColor(col[i]);cv.drawCircle(getWidth()*xy[i][0],getHeight()*xy[i][1],26,p);cv.drawText(l[i],getWidth()*xy[i][0]-70,getHeight()*xy[i][1]-40,p);}}}
 protected void onCreate(Bundle b){super.onCreate(b);ScrollView sv=new ScrollView(this);LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(36,36,36,36);sv.addView(root);
 TextView t=new TextView(this);t.setText("Amber Spot\nEvery journey detects. Every repair proves.");t.setTextSize(26);root.addView(t);
 LinearLayout roles=new LinearLayout(this);for(String r:new String[]{"Customer","Govt/Admin","Contractor"}){Button btn=new Button(this);btn.setText(r);btn.setOnClickListener(v->{role=r;show();});roles.addView(btn);}root.addView(roles);
 status=new TextView(this);status.setTextSize(18);root.addView(status);
 map=new MapView(this);map.setLayoutParams(new LinearLayout.LayoutParams(-1,520));root.addView(map);
 body=new TextView(this);body.setTextSize(17);root.addView(body);
 String[][]acts={{"Manual report pothole","Simulate crash + Bluetooth relay"},{"Govt: validate + assign contractor","Export report (proposed API)"},{"Contractor: submit proof","Verify repair loop"}};
 for(int i=0;i<3;i++)for(String a:acts[i]){Button btn=new Button(this);btn.setText(a);btn.setOnClickListener(v->{reports++;status.setText("Done: "+a+" | actions="+reports+"\nLoop: detected -> corroborated -> govt validates -> contractor proof -> repeat-pass verification -> close/reopen");});root.addView(btn);}
 setContentView(sv);SensorManager sm=(SensorManager)getSystemService(SENSOR_SERVICE);if(sm!=null){sm.registerListener(this,sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER),SensorManager.SENSOR_DELAY_UI);sm.registerListener(this,sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE),SensorManager.SENSOR_DELAY_UI);}show();}
 void show(){if(role.equals("Customer"))body.setText("CUSTOMER\nLive accelerometer+gyroscope bump detection (shake phone). Manual photo/geo report like RajmargYatra. Auto hotspot corroboration from many users. Crash countdown -> Bluetooth relay to nearest phone with internet -> ambulance alert simulation + warn upcoming drivers.");
 else if(role.equals("Govt/Admin"))body.setText("GOVERNMENT / ADMIN LOGIN (demo)\nHotspot map above: bad road, traffic, accident, death spot + reason. Validate, prioritise, assign contractor, deadline.\nProposed integration API/export only, NOT live: RajmargYatra photo+geo routing/tracking; eDAR/iRAD accident & blackspot records; CPGRAMS grievance escalation; NHAI One contractor workflow.");
 else body.setText("CONTRACTOR\nAssigned case, exact who/when/what/where. Submit before/after proof matching crash time/place/harm. Daylight photo cannot close night hazard. Independent repeat sensor passes verify smoothness; engineer sign-off; close or reopen.");}
 public void onSensorChanged(SensorEvent e){double m=Math.sqrt(e.values[0]*e.values[0]+e.values[1]*e.values[1]+e.values[2]*e.values[2]);long now=System.currentTimeMillis();if(e.sensor.getType()==Sensor.TYPE_ACCELEROMETER&&m>18&&now-last>800){bumps++;last=now;}status.setText(role+" | sensor="+e.sensor.getName()+" magnitude="+String.format("%.1f",m)+" bumps="+bumps);}
 public void onAccuracyChanged(Sensor s,int a){}
}
