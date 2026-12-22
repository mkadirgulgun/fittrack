import Dexie,{type Table}from'dexie';
export type Measurement={id?:number,date:string,week:number,weight?:number,waist?:number,belly?:number,chest?:number,shoulders?:number,rightArm?:number,leftArm?:number,rightLeg?:number,leftLeg?:number,hips?:number};
export type Workout={id?:number,date:string,name:string,weight:number,sets:number,reps:number,note?:string};
export type Photo={id?:number,date:string,week:number,angle:string,name:string,data:string};
class FitDB extends Dexie{measurements!:Table<Measurement,number>;workouts!:Table<Workout,number>;photos!:Table<Photo,number>;constructor(){super('FitTrackDB');this.version(1).stores({measurements:'++id,week,date',workouts:'++id,date',photos:'++id,week,angle,date'});}}
export const db=new FitDB();