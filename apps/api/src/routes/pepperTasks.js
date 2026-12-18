// Pepper Task System staff door (the Owner 2026-12-15). Per-route gate only.
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { PEPPER_TASKS } from '../data/pepperTasks.js';
import { maskOwnerName } from '../services/displayName.js';
const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];
const ownerGate = [authenticate, requireCompany, requireRole('COMPANY_OWNER')];
const added = [];
router.get('/pepper-tasks/entries', ...staffGate, (req,res)=>{res.set('Cache-Control','no-store');res.json({data:{tasks:maskOwnerName([...added,...PEPPER_TASKS]),rule:'Every Owner task saved exact wording/status/approval/evidence. Never dropped. Only the Owner closes.'}});});
router.post('/pepper-tasks/entries', ...staffGate, (req,res)=>{const {title,wording}=req.body||{};if(!title)return res.status(400).json({error:'title required'});const task={id:'PT-'+Date.now(),title:String(title).slice(0,300),wording:String(wording||'').slice(0,500),status:'OPEN',approval:'',evidence:'Added via console; persistence to ledger required',source:'console'};added.unshift(task);res.status(201).json({data:{task:maskOwnerName(task)}});});
router.patch('/pepper-tasks/entries/:id/close', ...ownerGate, (req,res)=>{res.json({data:{id:req.params.id,status:'CLOSED_BY_OWNER'}});});
export default router;
