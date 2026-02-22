import { prisma } from './db.js';
import bcrypt from 'bcryptjs';

const hash = (p) => bcrypt.hashSync(p, 10);

async function seed() {
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.message.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.kanbanColumn.deleteMany();
  await prisma.phaseGate.deleteMany();
  await prisma.phase.deleteMany();
  await prisma.budgetEscalation.deleteMany();
  await prisma.vendorDeliverable.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.changeRequest.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const chips = 'Chhattisgarh Infotech Promotion Society (CHiPS)';
  const ramtech = 'M/s RAMTeCH Software Solution Pvt. Ltd.';

  // CHIPS Leadership (from org chart - on deputation)
  const prabhat = await prisma.user.create({
    data: {
      name: 'Prabhat Malik',
      email: 'prabhat.malik@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Prabhat+Malik&background=1e3a5f&color=fff',
      status: 'offline',
      role: 'Super Admin',
      designation: 'CEO, CHiPS',
      department: 'Leadership',
      payroll_type: chips,
      governanceLevel: 1
    }
  });

  const mayank = await prisma.user.create({
    data: {
      name: 'Mayank Agrawal',
      email: 'mayank.agrawal@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Mayank+Agrawal&background=0D8ABC&color=fff',
      status: 'offline',
      role: 'Admin',
      designation: 'COO, CHiPS',
      department: 'Leadership',
      payroll_type: chips,
      reportingToId: prabhat.id,
      governanceLevel: 1
    }
  });

  const shashank = await prisma.user.create({
    data: {
      name: 'Shashank Pandey',
      email: 'shashank.pandey@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Shashank+Pandey&background=6366F1&color=fff',
      status: 'offline',
      role: 'Admin',
      designation: 'ACEO, CHiPS',
      department: 'Leadership',
      payroll_type: chips,
      reportingToId: prabhat.id,
      governanceLevel: 1
    }
  });

  const anupam = await prisma.user.create({
    data: {
      name: 'Anupam Ashish Toppo',
      email: 'anupam.toppo@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Anupam+Toppo&background=10B981&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'JCEO, CHiPS',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 1
    }
  });

  const ashri = await prisma.user.create({
    data: {
      name: 'Ashri Mishra',
      email: 'ashri.mishra@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Ashri+Mishra&background=EC4899&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'JCEO, CHiPS',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 1
    }
  });

  // Establishment section
  const sandeep = await prisma.user.create({
    data: {
      name: 'Sandeep Tikariha',
      email: 'sandeep.tikariha@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Sandeep+Tikariha&background=0D8ABC&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Senior Manager Techno Commercial',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 2
    }
  });

  const swati = await prisma.user.create({
    data: {
      name: 'Swati Garg Saxena',
      email: 'swati.saxena@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Swati+Saxena&background=F59E0B&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Senior Manager- Quality Assurance',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 2
    }
  });

  const ranjeet = await prisma.user.create({
    data: {
      name: 'Ranjeet Singh',
      email: 'ranjeet.singh@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Ranjeet+Singh&background=8B5CF6&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Sr. Manager Infrastructure',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 2
    }
  });

  const suman = await prisma.user.create({
    data: {
      name: 'Suman Singh',
      email: 'suman.singh@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Suman+Singh&background=14B8A6&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Manager SWAN',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 3
    }
  });

  const shridhar = await prisma.user.create({
    data: {
      name: 'Shridhar Diwan',
      email: 'shridhar.diwan@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Shridhar+Diwan&background=EF4444&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Manager eProcurement',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: shashank.id,
      governanceLevel: 3
    }
  });

  const harish = await prisma.user.create({
    data: {
      name: 'Harish Kumar Sinha',
      email: 'harish.sinha@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Harish+Sinha&background=6366F1&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Sr. Manager',
      department: 'Establishment',
      payroll_type: chips,
      reportingToId: sandeep.id,
      governanceLevel: 2
    }
  });

  // Project section
  const ashok = await prisma.user.create({
    data: {
      name: 'P Ashok Swamy',
      email: 'ashok.swamy@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Ashok+Swamy&background=1e3a5f&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Director FinTech',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 2
    }
  });

  const priya = await prisma.user.create({
    data: {
      name: 'Priya Sharma',
      email: 'priya.sharma@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Priya+Sharma&background=EC4899&color=fff',
      status: 'offline',
      role: 'Employee',
      designation: 'Investment Facilitation Associate',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 5
    }
  });

  const smita = await prisma.user.create({
    data: {
      name: 'Smita Jain',
      email: 'smita.jain@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Smita+Jain&background=10B981&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Sr. Manager HR',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 6
    }
  });

  const tarun = await prisma.user.create({
    data: {
      name: 'Tarun Lal Amariya',
      email: 'tarun.amariya@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Tarun+Amariya&background=F59E0B&color=fff',
      status: 'offline',
      role: 'Project Manager',
      designation: 'Project Manager (e-Procurement)',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 3
    }
  });

  const umesh = await prisma.user.create({
    data: {
      name: 'Umesh Singh Kshatri',
      email: 'umesh.kshatri@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Umesh+Kshatri&background=8B5CF6&color=fff',
      status: 'offline',
      role: 'Employee',
      designation: 'Sr. Executive, SWAN',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 5
    }
  });

  const sanjeev = await prisma.user.create({
    data: {
      name: 'Sanjeev Sharma',
      email: 'sanjeev.sharma@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Sanjeev+Sharma&background=14B8A6&color=fff',
      status: 'offline',
      role: 'Employee',
      designation: 'P.R.O',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 5
    }
  });

  const harsh = await prisma.user.create({
    data: {
      name: 'Harsh Bandhe',
      email: 'harsh.bandhe@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Harsh+Bandhe&background=EF4444&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Senior Manager (SWAN)',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 2
    }
  });

  const shailesh = await prisma.user.create({
    data: {
      name: 'Shailesh Kumar Soni',
      email: 'shailesh.soni@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Shailesh+Soni&background=0D8ABC&color=fff',
      status: 'offline',
      role: 'Project Manager',
      designation: 'Project Head (e-Proc)',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 3
    }
  });

  const kiran = await prisma.user.create({
    data: {
      name: 'Kiran Divya',
      email: 'kiran.divya@chips.gov.in',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Kiran+Divya&background=EC4899&color=fff',
      status: 'offline',
      role: 'Manager',
      designation: 'Technical Manager',
      department: 'Project',
      payroll_type: chips,
      reportingToId: mayank.id,
      governanceLevel: 3
    }
  });

  // RamTech vendor users
  const neha = await prisma.user.create({
    data: {
      name: 'Neha Agarwal',
      email: 'neha.agarwal@ramtech.com',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Neha+Agarwal&background=EC4899&color=fff',
      status: 'offline',
      role: 'Team Lead',
      designation: 'Team Lead - GIS',
      department: 'RamTech',
      payroll_type: ramtech,
      reportingToId: harish.id,
      governanceLevel: 4
    }
  });

  const anudeep = await prisma.user.create({
    data: {
      name: 'Anudeep Lingala',
      email: 'anudeep.lingala@ramtech.com',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Anudeep+Lingala&background=10B981&color=fff',
      status: 'offline',
      role: 'Employee',
      designation: 'Sr. GIS Developer',
      department: 'RamTech',
      payroll_type: ramtech,
      reportingToId: harish.id,
      governanceLevel: 5
    }
  });

  const praneeth = await prisma.user.create({
    data: {
      name: 'Praneeth Morampudi',
      email: 'praneeth.m@ramtech.com',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Praneeth+Morampudi&background=F59E0B&color=fff',
      status: 'offline',
      role: 'Super Admin',
      designation: 'UI/UX Designer',
      department: 'RamTech',
      payroll_type: ramtech,
      reportingToId: harish.id,
      governanceLevel: 5
    }
  });

  const hemant = await prisma.user.create({
    data: {
      name: 'Hemant Kumar Chandra',
      email: 'hemant.chandra@ramtech.com',
      passwordHash: hash('password123'),
      avatar: 'https://ui-avatars.com/api/?name=Hemant+Chandra&background=8B5CF6&color=fff',
      status: 'offline',
      role: 'Employee',
      designation: 'Programmer - GIS',
      department: 'RamTech',
      payroll_type: ramtech,
      reportingToId: harish.id,
      governanceLevel: 5
    }
  });

  const users = [prabhat, mayank, shashank, anupam, ashri, sandeep, swati, ranjeet, suman, shridhar, harish, ashok, priya, smita, tarun, umesh, sanjeev, harsh, shailesh, kiran, neha, anudeep, praneeth, hemant];

  const defaultProject = await prisma.project.create({
    data: { name: 'GIS Implementation', description: 'State Geo Portal and GIS services project', deliveryModel: 'Hybrid' }
  });

  const colTodo = await prisma.kanbanColumn.create({
    data: { title: 'To Do', color: 'bg-google-red', text: 'text-google-red', projectId: defaultProject.id }
  });
  const colProgress = await prisma.kanbanColumn.create({
    data: { title: 'In Progress', color: 'bg-google-blue', text: 'text-google-blue', projectId: defaultProject.id }
  });
  const colReview = await prisma.kanbanColumn.create({
    data: { title: 'Review', color: 'bg-google-yellow', text: 'text-google-yellow', projectId: defaultProject.id }
  });
  const colDone = await prisma.kanbanColumn.create({
    data: { title: 'Done', color: 'bg-google-green', text: 'text-google-green', projectId: defaultProject.id }
  });

  const tags = await Promise.all([
    prisma.tag.create({ data: { id: 'tag1', name: 'Design', color: '#EC4899' } }),
    prisma.tag.create({ data: { id: 'tag2', name: 'UI/UX', color: '#8B5CF6' } }),
    prisma.tag.create({ data: { id: 'tag3', name: 'Backend', color: '#3B82F6' } }),
    prisma.tag.create({ data: { id: 'tag4', name: 'Frontend', color: '#10B981' } }),
    prisma.tag.create({ data: { id: 'tag5', name: 'AI', color: '#F59E0B' } }),
    prisma.tag.create({ data: { id: 'tag6', name: 'Bug', color: '#EF4444' } }),
    prisma.tag.create({ data: { id: 'tag7', name: 'Maintenance', color: '#6B7280' } }),
    prisma.tag.create({ data: { id: 'tag8', name: 'GIS', color: '#0EA5E9' } })
  ]);

  const t1 = await prisma.task.create({
    data: {
      title: 'State Geo Portal UI Refresh',
      description: 'Redesign the main dashboard for the State Geo Portal. Focus on accessibility and map layer visibility.',
      taskType: 'Story',
      status: colProgress.id,
      priority: 'High',
      dueDate: '2023-11-15',
      department: 'RamTech',
      tags: JSON.stringify(['Design', 'UI/UX', 'GIS']),
      timeSpent: 120,
      assigneeId: praneeth.id,
      projectId: defaultProject.id
    }
  });
  await prisma.subtask.createMany({
    data: [
      { taskId: t1.id, title: 'Analyze user heatmaps', completed: true },
      { taskId: t1.id, title: 'Create wireframes for map controls', completed: true },
      { taskId: t1.id, title: 'High-fidelity mockups', completed: false }
    ]
  });
  await prisma.comment.create({
    data: { taskId: t1.id, userId: harish.id, text: 'Ensure the legend is collapsible on mobile.', timestamp: '2 days ago' }
  });

  const t2 = await prisma.task.create({
    data: {
      title: 'Integrate Vector Tile Service',
      description: 'Optimize map loading speed by implementing vector tiles for the district boundaries layer.',
      taskType: 'Task',
      status: colTodo.id,
      priority: 'Critical',
      dueDate: '2023-11-20',
      department: 'RamTech',
      tags: JSON.stringify(['Backend', 'GIS']),
      assigneeId: anudeep.id,
      projectId: defaultProject.id
    }
  });
  await prisma.subtask.createMany({
    data: [
      { taskId: t2.id, title: 'Configure GeoServer', completed: false },
      { taskId: t2.id, title: 'Update frontend client', completed: false }
    ]
  });

  const t3 = await prisma.task.create({
    data: {
      title: 'Fix Login Session Timeout',
      description: 'Users are being logged out prematurely when switching between map views.',
      taskType: 'Bug',
      status: colReview.id,
      priority: 'Medium',
      dueDate: '2023-11-12',
      department: 'RamTech',
      tags: JSON.stringify(['Bug', 'Frontend']),
      timeSpent: 45,
      assigneeId: anudeep.id,
      projectId: defaultProject.id
    }
  });
  await prisma.comment.create({
    data: { taskId: t3.id, userId: neha.id, text: 'I think it is related to the token refresh logic.', timestamp: '1 hour ago' }
  });

  await prisma.task.create({
    data: {
      title: 'Vendor Performance Report',
      description: 'Prepare the monthly performance report for the GIS implementation project.',
      taskType: 'Task',
      status: colDone.id,
      priority: 'Low',
      dueDate: '2023-11-10',
      department: 'RamTech',
      tags: JSON.stringify(['Maintenance']),
      timeSpent: 30,
      assigneeId: neha.id,
      projectId: defaultProject.id
    }
  });

  const channel = await prisma.channel.create({
    data: {
      id: 'general',
      name: 'Team General',
      type: 'group',
      members: JSON.stringify([prabhat.id, mayank.id, shashank.id, harish.id, neha.id, anudeep.id, praneeth.id, hemant.id])
    }
  });

  await prisma.message.createMany({
    data: [
      { userId: prabhat.id, text: 'Harish, can we get an update on the Geo Portal timeline?', timestamp: '10:30 AM', channelId: channel.id },
      { userId: harish.id, text: 'Sure, I will sync with Neha and get back to you.', timestamp: '10:32 AM', channelId: channel.id },
      { userId: neha.id, text: 'We are on track for the beta release next week.', timestamp: '10:35 AM', channelId: channel.id }
    ]
  });

  await prisma.attendanceRecord.createMany({
    data: [
      { userId: prabhat.id, date: '2023-11-01', checkIn: '09:00 AM', checkOut: '05:00 PM', duration: '8h' },
      { userId: prabhat.id, date: '2023-11-02', checkIn: '09:15 AM', checkOut: '05:15 PM', duration: '8h' },
      { userId: prabhat.id, date: '2023-11-03', checkIn: '08:55 AM', checkOut: '04:55 PM', duration: '8h' }
    ]
  });

  await prisma.notification.createMany({
    data: [
      { title: 'Task Assigned', description: 'Neha assigned you "Integrate Vector Tile Service"', time: '10 mins ago', read: false, type: 'info' },
      { title: 'Deadline Warning', description: 'Task "State Geo Portal UI" is due soon', time: '1 hour ago', read: false, type: 'alert' },
      { title: 'System Update', description: 'GeoServer patched successfully', time: '1 day ago', read: true, type: 'success' }
    ]
  });

  await prisma.auditLog.createMany({
    data: [
      { action: 'System Init', userId: 'system', userName: 'System', details: 'Flowqet Workspace Initialized', timestamp: new Date(Date.now() - 86400000).toLocaleString(), entityType: 'System' },
      { action: 'User Login', userId: prabhat.id, userName: 'Prabhat Malik', details: 'Session started', timestamp: new Date(Date.now() - 3600000).toLocaleString(), entityType: 'Auth' },
      { action: 'Task Created', userId: harish.id, userName: 'Harish Kumar Sinha', details: 'Created task "GIS Data Migration"', timestamp: new Date(Date.now() - 1800000).toLocaleString(), entityType: 'Task' }
    ]
  });

  const actualCount = await prisma.user.count();
  console.log('Database seeded successfully!');
  console.log(`Total users in DB: ${actualCount}`);
  console.log('CHIPS Leadership & Team (password: password123):');
  users.forEach(u => console.log(`  - ${u.email} (${u.designation})`));
}

seed().catch(console.error).finally(() => prisma.$disconnect());
