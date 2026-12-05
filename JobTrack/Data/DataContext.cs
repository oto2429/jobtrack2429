using JobTrack.Models;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.Data;

public class DataContext : DbContext
{
    public DataContext(DbContextOptions<DataContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Job> Jobs { get; set; }
    public DbSet<JobApplication> JobApplications { get; set; }
    public DbSet<SavedJob> SavedJobs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
        });

        modelBuilder.Entity<Job>(e =>
        {
            e.HasOne(j => j.PostedByUser).WithMany(u => u.PostedJobs)
                .HasForeignKey(j => j.PostedByUserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(j => new { j.Status, j.PostedAt });
        });

        modelBuilder.Entity<JobApplication>(e =>
        {
            e.HasOne<Job>().WithMany()
                .HasForeignKey(a => a.JobId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne<User>().WithMany()
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(a => new { a.JobId, a.UserId }).IsUnique();
        });

        modelBuilder.Entity<SavedJob>(e =>
        {
            e.HasKey(s => new { s.UserId, s.JobId });

            e.HasOne<Job>().WithMany()
                .HasForeignKey(s => s.JobId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne<User>().WithMany()
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}